'use client';

import { useState, useEffect } from 'react';
import { auth } from '@/lib/firebaseConfig';
import teamService from '@/lib/teamService';
import type { TeamMember, Organization, UserRole } from '@/lib/types/team';
import { hasPermission, isAdmin } from '@/lib/types/team';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Users, UserPlus, Mail, Trash2, Shield, Eye, Edit, FileText, BarChart, Building } from 'lucide-react';

interface TeamManagementProps {
  user: any;
  setView?: (view: string) => void;
  userPlan?: string;
}

export default function TeamManagement({ user, setView, userPlan = 'free' }: TeamManagementProps) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [currentMember, setCurrentMember] = useState<TeamMember | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadTeamData();
  }, [user]);

  async function loadTeamData() {
    if (!user) return;

    try {
      setLoading(true);
      const { organization: org, member } = await teamService.getUserOrganization(user.uid);
      
      // Auto-fix: If user's plan doesn't match org plan, update it
      if (org && org.ownerId === user.uid) {
        const needsUpdate = (
          (userPlan === 'accountant' && org.plan !== 'ca') ||
          (userPlan === 'pro' && org.plan !== 'pro') ||
          (org.plan === 'free' && org.maxUsers === 1)
        );
        
        if (needsUpdate) {
          console.log('🔧 Auto-fixing organization plan...');
          await teamService.updateOrganizationPlan(org.id, userPlan);
          // Reload after update
          const { organization: updatedOrg, member: updatedMember } = await teamService.getUserOrganization(user.uid);
          setOrganization(updatedOrg);
          setCurrentMember(updatedMember);
          
          if (updatedOrg) {
            const members = await teamService.getTeamMembers(updatedOrg.id);
            setTeamMembers(members);
          }
          toast('Organization Updated', 'Your team plan has been updated!', 'success');
          return;
        }
        
        // Auto-fix: If organization doesn't have an inviteCode, generate one
        if (!org.inviteCode) {
          console.log('🔧 Generating invite code for organization...');
          const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
          await teamService.updateOrganizationInviteCode(org.id, inviteCode);
          // Reload after update
          const { organization: updatedOrg, member: updatedMember } = await teamService.getUserOrganization(user.uid);
          setOrganization(updatedOrg);
          setCurrentMember(updatedMember);
          
          if (updatedOrg) {
            const members = await teamService.getTeamMembers(updatedOrg.id);
            setTeamMembers(members);
          }
          toast('Invite Code Generated', 'Your team invite code is ready!', 'success');
          return;
        }
      }
      
      setOrganization(org);
      setCurrentMember(member);

      if (org) {
        const members = await teamService.getTeamMembers(org.id);
        setTeamMembers(members);
      }
    } catch (error) {
      console.error('Error loading team data:', error);
      toast('Error', 'Failed to load team data', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function copyInviteCode() {
    if (!organization?.inviteCode) return;
    
    navigator.clipboard.writeText(organization.inviteCode);
    toast('Invite Code Copied!', `Share code: ${organization.inviteCode}`, 'success');
    setShowInviteDialog(false);
  }

  async function handleJoinWithCode() {
    if (!user) return;
    
    if (!joinCode || joinCode.trim().length < 4) {
      toast('Invalid Code', 'Please enter a valid invite code', 'error');
      return;
    }

    try {
      const result = await teamService.joinTeamWithCode(
        joinCode.trim(),
        user.uid,
        user.displayName || user.email || 'Team Member',
        user.email || ''
      );

      if (result.success) {
        toast('Joined Successfully!', 'Welcome to the team!', 'success');
        setJoinCode('');
        setShowJoinDialog(false);
        // Refresh page to show new organization
        window.location.reload();
      } else {
        toast('Invalid Code', 'Team not found or full', 'error');
      }
    } catch (error) {
      console.error('Error joining team:', error);
      toast('Error', 'Failed to join team', 'error');
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!organization || !currentMember) return;

    if (!isAdmin(currentMember)) {
      toast('Permission Denied', 'Only admins can remove team members', 'error');
      return;
    }

    if (window.confirm('Are you sure you want to remove this team member?')) {
      try {
        await teamService.removeTeamMember(organization.id, memberId);
        toast('Member Removed', 'Team member has been removed successfully', 'success');
        
        // Reload page to refresh all team data
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (error) {
        console.error('Error removing member:', error);
        toast('Error', 'Failed to remove team member', 'error');
      }
    }
  }

  async function handleChangeRole(memberId: string, newRole: UserRole) {
    if (!organization || !currentMember) return;

    if (!isAdmin(currentMember)) {
      toast('Permission Denied', 'Only admins can change roles', 'error');
      return;
    }

    try {
      await teamService.updateMemberRole(organization.id, memberId, newRole);
      toast('Role Updated', 'Team member role has been updated', 'success');
      loadTeamData();
    } catch (error) {
      console.error('Error updating role:', error);
      toast('Error', 'Failed to update role', 'error');
    }
  }

  const getRoleBadge = (role: UserRole) => {
    const variants = {
      admin: 'default',
      member: 'secondary',
      viewer: 'outline',
    };
    const icons = {
      admin: <Shield className="w-3 h-3 mr-1" />,
      member: <Edit className="w-3 h-3 mr-1" />,
      viewer: <Eye className="w-3 h-3 mr-1" />,
    };
    return (
      <Badge variant={variants[role] as any} className="flex items-center">
        {icons[role]}
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </Badge>
    );
  };

  const getRolePermissions = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'Full access to all features and settings';
      case 'member':
        return 'Can create and edit invoices, purchases, and customers';
      case 'viewer':
        return 'Read-only access to invoices and reports';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading team...</p>
        </div>
      </div>
    );
  }

  async function createOrganization() {
    if (!user) return;
    
    try {
      const orgName = user.displayName || user.email?.split('@')[0] || 'My Organization';
      const newOrg = await teamService.createOrganization(
        user.uid,
        orgName + "'s Team",
        {
          businessName: orgName + "'s Business",
          email: user.email || '',
          name: user.displayName || user.email || 'Owner',
          gstin: '',
          phone: '',
          address: '',
          logo: '',
          invoicePrefix: 'INV'
        },
        userPlan // Pass user's actual plan
      );
      
      toast('Organization Created', 'Your team workspace is ready!', 'success');
      await loadTeamData();
    } catch (error) {
      console.error('Error creating organization:', error);
      toast('Error', 'Failed to create organization', 'error');
    }
  }

  if (!organization) {
    return (
      <div className="p-6">
        {setView && (
          <Button onClick={() => setView('dashboard')} className="mb-4">
            ← Back to Dashboard
          </Button>
        )}
        <div className="text-center py-12">
          <Users className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Organization</h3>
          <p className="text-gray-600 mb-6">Create your team workspace to start collaborating</p>
          <Button onClick={createOrganization} size="lg">
            <UserPlus className="w-4 h-4 mr-2" />
            Create Team Workspace
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Back Button */}
      {setView && (
        <Button onClick={() => setView('dashboard')} variant="ghost">
          ← Back to Dashboard
        </Button>
      )}
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-2">
            <Users className="w-8 h-8" />
            Team Management
          </h2>
          <p className="text-gray-600 mt-1">
            {organization.name} • {teamMembers.length} / {organization.maxUsers} members
          </p>
          <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800 font-medium">🎯 Team Workspace Features:</p>
            <ul className="text-xs text-blue-700 mt-1 space-y-1">
              <li>✅ <strong>Shared Invoices:</strong> Go to Dashboard to see team's invoices (coming soon)</li>
              <li>✅ <strong>Shared Customers:</strong> All team members access same customer list (coming soon)</li>
              <li>✅ <strong>Shared Reports:</strong> View team analytics together (coming soon)</li>
              <li>✅ <strong>Member Management:</strong> Add/remove team members (working now!)</li>
            </ul>
            <p className="text-xs text-blue-600 mt-2">
              💡 <strong>Note:</strong> Your CA client invite code is separate and on the CA Dashboard.
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          {/* Join with Code Button */}
          <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Join with Code
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Join a Team</DialogTitle>
                <DialogDescription>
                  Enter the invite code shared by your team admin
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Team Invite Code</label>
                  <Input
                    type="text"
                    placeholder="ABC123"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="text-center text-2xl tracking-wider font-mono uppercase"
                  />
                </div>
                
                <Button onClick={handleJoinWithCode} className="w-full">
                  Join Team
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Invite Member Button (Admin only) */}
          {isAdmin(currentMember) && (
            <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Invite Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Team Invite Code</DialogTitle>
                <DialogDescription>
                  Share this code with people you want to join your team
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                <div className="bg-gray-100 p-6 rounded-lg text-center">
                  <p className="text-sm text-gray-600 mb-2">Your Team Code</p>
                  <p className="text-4xl font-bold tracking-wider text-purple-600">
                    {organization?.inviteCode || 'Loading...'}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    This code never expires and can be shared with multiple people
                  </p>
                </div>
                
                <Button onClick={copyInviteCode} className="w-full">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Copy Code
                </Button>
              </div>
            </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Quick Actions - Team Collaboration */}
      <Card className="border-purple-200 bg-purple-50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-600" />
            Team Workspace - Quick Actions
          </CardTitle>
          <CardDescription>
            What your team can do together (shared data across all members)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              className="h-auto flex-col items-start p-4 hover:bg-purple-100"
              onClick={() => setView && setView('create_invoice')}
            >
              <FileText className="w-6 h-6 mb-2 text-purple-600" />
              <div className="text-left">
                <p className="font-semibold">Create Team Invoice</p>
                <p className="text-xs text-gray-500">All members can see/edit</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto flex-col items-start p-4 hover:bg-purple-100"
              onClick={() => setView && setView('customers')}
            >
              <Users className="w-6 h-6 mb-2 text-purple-600" />
              <div className="text-left">
                <p className="font-semibold">Shared Customers</p>
                <p className="text-xs text-gray-500">Common customer database</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto flex-col items-start p-4 hover:bg-purple-100"
              onClick={() => setView && setView('reports')}
            >
              <BarChart className="w-6 h-6 mb-2 text-purple-600" />
              <div className="text-left">
                <p className="font-semibold">Team Reports</p>
                <p className="text-xs text-gray-500">Analytics for all invoices</p>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto flex-col items-start p-4 hover:bg-purple-100"
              onClick={() => setView && setView('dashboard')}
            >
              <Building className="w-6 h-6 mb-2 text-purple-600" />
              <div className="text-left">
                <p className="font-semibold">Team Dashboard</p>
                <p className="text-xs text-gray-500">Overview of team activity</p>
              </div>
            </Button>
          </div>
          
          <div className="mt-4 p-3 bg-white rounded-lg border border-purple-200">
            <p className="text-sm font-semibold text-purple-900 mb-2">💡 How Team Collaboration Works:</p>
            <ul className="text-xs text-gray-700 space-y-1">
              <li>• <strong>Shared Data:</strong> All invoices, customers, and reports are shared across the team</li>
              <li>• <strong>Real-time Sync:</strong> Changes made by one member appear instantly for everyone</li>
              <li>• <strong>Role-based Access:</strong> Admins can manage members, Members can edit, Viewers can only read</li>
              <li>• <strong>Coming Soon:</strong> Activity feed, comments, and notifications</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Plan Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Current Plan</CardTitle>
          <CardDescription>
            Your {organization.plan.toUpperCase()} plan allows up to {organization.maxUsers} team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">
                {organization.currentUsers} of {organization.maxUsers} seats used
              </p>
              <div className="w-64 h-2 bg-gray-200 rounded-full mt-2">
                <div 
                  className="h-2 bg-purple-600 rounded-full transition-all"
                  style={{ width: `${(organization.currentUsers / organization.maxUsers) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Team Members List */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>Manage your team members and their roles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-purple-600 font-semibold">
                      {member.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{member.name}</p>
                      {member.userId === organization.ownerId && (
                        <Badge variant="default">Owner</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{member.email}</p>
                    <p className="text-xs text-gray-500">
                      Joined {member.joinedAt?.toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getRoleBadge(member.role)}
                  
                  {isAdmin(currentMember) && member.userId !== organization.ownerId && (
                    <div className="flex items-center gap-2">
                      <Select
                        value={member.role}
                        onValueChange={(value: UserRole) => handleChangeRole(member.id, value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMember(member.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Permissions Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Role Permissions</CardTitle>
          <CardDescription>What each role can do</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-5 h-5 text-purple-600" />
                <h4 className="font-semibold">Admin</h4>
              </div>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>✓ Create, edit, delete invoices</li>
                <li>✓ Manage purchases & expenses</li>
                <li>✓ View & export reports</li>
                <li>✓ Invite & remove team members</li>
                <li>✓ Change settings & billing</li>
              </ul>
            </div>
            
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Edit className="w-5 h-5 text-blue-600" />
                <h4 className="font-semibold">Member</h4>
              </div>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>✓ Create & edit invoices</li>
                <li>✓ Create & edit purchases</li>
                <li>✓ Manage customers</li>
                <li>✓ View & export reports</li>
                <li>✗ Cannot manage team or settings</li>
              </ul>
            </div>
            
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Eye className="w-5 h-5 text-gray-600" />
                <h4 className="font-semibold">Viewer</h4>
              </div>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>✓ View invoices</li>
                <li>✓ View purchases</li>
                <li>✓ View customers</li>
                <li>✓ View reports</li>
                <li>✗ Cannot create or edit anything</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
