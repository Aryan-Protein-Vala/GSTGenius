// Team Management Service

import { db } from './firebaseConfig';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  Timestamp,
  serverTimestamp,
  collectionGroup,
  increment,
  deleteField 
} from 'firebase/firestore';
import type { 
  Organization, 
  TeamMember, 
  TeamInvitation, 
  UserRole,
  DEFAULT_PERMISSIONS 
} from './types/team';
import { DEFAULT_PERMISSIONS as PERMISSIONS } from './types/team';

// Generate unique invite code
function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Generate simple 6-character invite code (like CA codes)
function generateSimpleInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Create new organization (when user first signs up or upgrades)
export async function createOrganization(
  userId: string, 
  orgName: string, 
  businessDetails: any,
  userPlan: string = 'free'
): Promise<string> {
  const orgRef = doc(collection(db, 'organizations'));
  const orgId = orgRef.id;

  // Set maxUsers based on plan
  let maxUsers = 10; // Default: generous limit for all
  let orgPlan: 'free' | 'starter' | 'pro' | 'business' | 'ca' = 'free';
  
  if (userPlan === 'accountant') {
    maxUsers = 50; // Accountant plan gets more
    orgPlan = 'ca';
  } else if (userPlan === 'pro') {
    orgPlan = 'pro';
  }

  // Generate permanent organization invite code (like CA invite codes)
  const orgInviteCode = generateSimpleInviteCode();

  const organization: Organization = {
    id: orgId,
    name: orgName,
    ownerId: userId,
    plan: orgPlan,
    maxUsers: maxUsers,
    currentUsers: 1,
    inviteCode: orgInviteCode, // Permanent invite code for this organization
    createdAt: new Date(),
    updatedAt: new Date(),
    settings: {
      businessName: businessDetails.businessName || orgName,
      gstin: businessDetails.gstin || '',
      email: businessDetails.email || '',
      phone: businessDetails.phone || '',
      address: businessDetails.address || '',
      logo: businessDetails.logo || '',
      invoicePrefix: businessDetails.invoicePrefix || 'INV',
      defaultDueDays: 30,
    },
  };

  await setDoc(orgRef, {
    ...organization,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Add owner as admin member
  const ownerEmail = businessDetails.ownerEmail || businessDetails.email || '';
  const ownerName = businessDetails.ownerName || businessDetails.name || 'Owner';
  await addTeamMember(orgId, userId, ownerEmail, ownerName, 'admin', userId);

  // Update user document with organization reference (DON'T change role!)
  await updateDoc(doc(db, 'users', userId), {
    organizationId: orgId,
    // role is NOT updated - user keeps their existing role (ca or client)
  });

  return orgId;
}

// Get organization details
export async function getOrganization(orgId: string): Promise<Organization | null> {
  const orgDoc = await getDoc(doc(db, 'organizations', orgId));
  if (!orgDoc.exists()) return null;
  
  return {
    ...orgDoc.data(),
    id: orgDoc.id,
    createdAt: orgDoc.data().createdAt?.toDate(),
    updatedAt: orgDoc.data().updatedAt?.toDate(),
  } as Organization;
}

// Add team member
export async function addTeamMember(
  orgId: string,
  userId: string,
  email: string,
  name: string,
  role: UserRole,
  invitedBy: string
): Promise<void> {
  // Use userId as the document ID for easy lookup
  const memberRef = doc(db, 'organizations', orgId, 'members', userId);
  
  const member: TeamMember = {
    id: userId, // Use userId as the member ID
    userId,
    email: email || '', // Ensure email is never undefined
    name: name || 'Team Member', // Ensure name is never undefined
    role,
    status: 'active',
    invitedAt: new Date(),
    joinedAt: new Date(),
    invitedBy,
    permissions: PERMISSIONS[role],
  };

  await setDoc(memberRef, {
    ...member,
    invitedAt: serverTimestamp(),
    joinedAt: serverTimestamp(),
  });
}

// Get all team members
export async function getTeamMembers(orgId: string): Promise<TeamMember[]> {
  const membersSnap = await getDocs(collection(db, 'organizations', orgId, 'members'));
  
  return membersSnap.docs.map(doc => ({
    ...doc.data(),
    id: doc.id,
    invitedAt: doc.data().invitedAt?.toDate(),
    joinedAt: doc.data().joinedAt?.toDate(),
  } as TeamMember));
}

// Create team invitation
export async function createTeamInvitation(
  orgId: string,
  email: string,
  role: UserRole,
  invitedBy: string,
  invitedByName: string,
  customCode?: string
): Promise<TeamInvitation> {
  const inviteRef = doc(collection(db, 'organizations', orgId, 'invitations'));
  const inviteCode = customCode || generateInviteCode();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

  const invitation: TeamInvitation = {
    id: inviteRef.id,
    organizationId: orgId,
    email,
    role,
    invitedBy,
    invitedByName,
    status: 'pending',
    inviteCode,
    expiresAt,
    createdAt: new Date(),
  };

  await setDoc(inviteRef, {
    ...invitation,
    expiresAt: Timestamp.fromDate(expiresAt),
    createdAt: serverTimestamp(),
  });

  // TODO: Send email invitation
  // await sendInvitationEmail(email, inviteCode, invitedByName, orgName);

  return invitation;
}

// SIMPLIFIED: Join team with organization code (like CA connection)
export async function joinTeamWithCode(
  inviteCode: string,
  userId: string,
  userName: string,
  userEmail: string
): Promise<{success: boolean, orgId?: string}> {
  try {
    // Find organization by invite code
    const orgsQuery = query(
      collection(db, 'organizations'),
      where('inviteCode', '==', inviteCode.toUpperCase())
    );
    
    const orgsSnap = await getDocs(orgsQuery);
    
    if (orgsSnap.empty) {
      return { success: false };
    }
    
    const orgDoc = orgsSnap.docs[0];
    const orgId = orgDoc.id;
    const orgData = orgDoc.data() as Organization;
    
    // Check if user limit reached
    if (orgData.currentUsers >= orgData.maxUsers) {
      throw new Error('Team is full');
    }
    
    // Add user as team member
    await addTeamMember(
      orgId,
      userId,
      userEmail,
      userName,
      'member', // Default role
      orgData.ownerId // Invited by owner
    );
    
    // Update user document
    await updateDoc(doc(db, 'users', userId), {
      organizationId: orgId,
    });
    
    // Increment organization user count
    await updateDoc(doc(db, 'organizations', orgId), {
      currentUsers: increment(1),
      updatedAt: serverTimestamp(),
    });
    
    return { success: true, orgId };
  } catch (error) {
    console.error('Error joining team:', error);
    return { success: false };
  }
}

// Remove team member
export async function removeTeamMember(orgId: string, memberId: string): Promise<void> {
  const memberDoc = await getDoc(doc(db, 'organizations', orgId, 'members', memberId));
  if (!memberDoc.exists()) return;

  const memberData = memberDoc.data() as TeamMember;

  // Remove member
  await deleteDoc(doc(db, 'organizations', orgId, 'members', memberId));

  // Update user document - ONLY remove organizationId, keep their user role (ca/client)!
  await updateDoc(doc(db, 'users', memberData.userId), {
    organizationId: deleteField(),
    // DON'T change role - CAs stay CAs, clients stay clients
  });

  // Decrement organization user count
  const org = await getOrganization(orgId);
  if (org) {
    await updateDoc(doc(db, 'organizations', orgId), {
      currentUsers: Math.max(0, org.currentUsers - 1),
      updatedAt: serverTimestamp(),
    });
  }
}

// Update member role
export async function updateMemberRole(
  orgId: string,
  memberId: string,
  newRole: UserRole
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'members', memberId), {
    role: newRole,
    permissions: PERMISSIONS[newRole],
  });
}

// Get user's organization membership
export async function getUserOrganization(userId: string): Promise<{
  organization: Organization | null;
  member: TeamMember | null;
}> {
  const userDoc = await getDoc(doc(db, 'users', userId));
  if (!userDoc.exists()) return { organization: null, member: null };

  const userData = userDoc.data();
  const orgId = userData.organizationId;
  
  if (!orgId) return { organization: null, member: null };

  const organization = await getOrganization(orgId);
  if (!organization) return { organization: null, member: null };

  // Get member details
  const membersSnap = await getDocs(
    query(
      collection(db, 'organizations', orgId, 'members'),
      where('userId', '==', userId)
    )
  );

  const member = membersSnap.empty ? null : {
    ...membersSnap.docs[0].data(),
    id: membersSnap.docs[0].id,
    invitedAt: membersSnap.docs[0].data().invitedAt?.toDate(),
    joinedAt: membersSnap.docs[0].data().joinedAt?.toDate(),
  } as TeamMember;

  return { organization, member };
}

// Check if organization can add more users
export async function canAddMoreUsers(orgId: string): Promise<boolean> {
  const org = await getOrganization(orgId);
  if (!org) return false;
  
  return org.currentUsers < org.maxUsers;
}

// Update organization plan (migration helper)
export async function updateOrganizationPlan(orgId: string, userPlan: string): Promise<void> {
  let maxUsers = 10;
  let orgPlan: 'free' | 'starter' | 'pro' | 'business' | 'ca' = 'free';
  
  if (userPlan === 'accountant') {
    maxUsers = 50;
    orgPlan = 'ca';
  } else if (userPlan === 'pro') {
    maxUsers = 10;
    orgPlan = 'pro';
  }

  await updateDoc(doc(db, 'organizations', orgId), {
    plan: orgPlan,
    maxUsers: maxUsers,
    updatedAt: serverTimestamp(),
  });
}

// Update organization invite code (migration helper for existing orgs)
export async function updateOrganizationInviteCode(orgId: string, inviteCode: string): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId), {
    inviteCode: inviteCode,
    updatedAt: serverTimestamp(),
  });
}

export default {
  createOrganization,
  getOrganization,
  addTeamMember,
  getTeamMembers,
  createTeamInvitation,
  joinTeamWithCode,
  removeTeamMember,
  updateMemberRole,
  getUserOrganization,
  canAddMoreUsers,
  updateOrganizationPlan,
  updateOrganizationInviteCode,
};
