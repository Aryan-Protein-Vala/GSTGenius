// Team/Organization Types

export type UserRole = 'admin' | 'member' | 'viewer';

export interface TeamMember {
  id: string;
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  status: 'active' | 'pending' | 'inactive';
  invitedAt: Date;
  joinedAt?: Date;
  invitedBy: string;
  permissions: TeamPermissions;
}

export interface TeamPermissions {
  // Invoice permissions
  createInvoice: boolean;
  editInvoice: boolean;
  deleteInvoice: boolean;
  viewInvoice: boolean;
  
  // Purchase permissions
  createPurchase: boolean;
  editPurchase: boolean;
  deletePurchase: boolean;
  viewPurchase: boolean;
  
  // Customer permissions
  createCustomer: boolean;
  editCustomer: boolean;
  deleteCustomer: boolean;
  viewCustomer: boolean;
  
  // Report permissions
  viewReports: boolean;
  exportReports: boolean;
  
  // Settings permissions
  manageTeam: boolean;
  manageSettings: boolean;
  manageBilling: boolean;
}

export interface Organization {
  id: string;
  name: string;
  ownerId: string;
  plan: 'free' | 'starter' | 'pro' | 'business' | 'ca';
  maxUsers: number;
  currentUsers: number;
  inviteCode?: string; // Permanent organization invite code (like CA codes)
  createdAt: Date;
  updatedAt: Date;
  settings: OrganizationSettings;
}

export interface OrganizationSettings {
  businessName: string;
  gstin?: string;
  email: string;
  phone?: string;
  address?: string;
  logo?: string;
  invoicePrefix?: string;
  defaultDueDays: number;
}

export interface TeamInvitation {
  id: string;
  organizationId: string;
  email: string;
  role: UserRole;
  invitedBy: string;
  invitedByName: string;
  status: 'pending' | 'accepted' | 'expired' | 'rejected';
  inviteCode: string;
  expiresAt: Date;
  createdAt: Date;
}

// Default permissions by role
export const DEFAULT_PERMISSIONS: Record<UserRole, TeamPermissions> = {
  admin: {
    createInvoice: true,
    editInvoice: true,
    deleteInvoice: true,
    viewInvoice: true,
    createPurchase: true,
    editPurchase: true,
    deletePurchase: true,
    viewPurchase: true,
    createCustomer: true,
    editCustomer: true,
    deleteCustomer: true,
    viewCustomer: true,
    viewReports: true,
    exportReports: true,
    manageTeam: true,
    manageSettings: true,
    manageBilling: true,
  },
  member: {
    createInvoice: true,
    editInvoice: true,
    deleteInvoice: false,
    viewInvoice: true,
    createPurchase: true,
    editPurchase: true,
    deletePurchase: false,
    viewPurchase: true,
    createCustomer: true,
    editCustomer: true,
    deleteCustomer: false,
    viewCustomer: true,
    viewReports: true,
    exportReports: true,
    manageTeam: false,
    manageSettings: false,
    manageBilling: false,
  },
  viewer: {
    createInvoice: false,
    editInvoice: false,
    deleteInvoice: false,
    viewInvoice: true,
    createPurchase: false,
    editPurchase: false,
    deletePurchase: false,
    viewPurchase: true,
    createCustomer: false,
    editCustomer: false,
    deleteCustomer: false,
    viewCustomer: true,
    viewReports: true,
    exportReports: false,
    manageTeam: false,
    manageSettings: false,
    manageBilling: false,
  },
};

// Helper function to check permission
export function hasPermission(
  member: TeamMember | null | undefined,
  permission: keyof TeamPermissions
): boolean {
  if (!member) return false;
  return member.permissions[permission] === true;
}

// Helper to check if user is admin
export function isAdmin(member: TeamMember | null | undefined): boolean {
  return member?.role === 'admin';
}
