'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Building2, Users, ArrowRight, Crown, UserCheck, Eye, Plus, Copy, ArrowLeft } from 'lucide-react';
import teamService from '@/lib/teamService';

interface WorkspaceSelectorProps {
  user: any;
  userPlan?: string;
  onSelectWorkspace: (orgId: string) => void;
  onBack?: () => void;
}

interface WorkspaceInfo {
  id: string;
  name: string;
  memberCount: number;
  maxUsers: number;
  userRole: string;
  plan: string;
  inviteCode: string;
}

export default function WorkspaceSelector({ user, userPlan = 'free', onSelectWorkspace, onBack }: WorkspaceSelectorProps) {
  const [workspaces, setWorkspaces] = useState<WorkspaceInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  const loadWorkspaces = async () => {
    if (!user) return;
    setLoading(true);
      try {
        // Find all organizations where user is a member
        const membersQuery = query(
          collection(db, 'organizations'),
        );
        
        const orgsSnapshot = await getDocs(membersQuery);
        const workspaceList: WorkspaceInfo[] = [];

        for (const orgDoc of orgsSnapshot.docs) {
          // Check if user is a member of this org
          const memberRef = doc(db, 'organizations', orgDoc.id, 'members', user.uid);
          const memberSnap = await getDoc(memberRef);
          
          if (memberSnap.exists()) {
            const orgData = orgDoc.data();
            const memberData = memberSnap.data();
            
            workspaceList.push({
              id: orgDoc.id,
              name: orgData.name || 'Unnamed Workspace',
              memberCount: orgData.currentUsers || 0,
              maxUsers: orgData.maxUsers || 10,
              userRole: memberData.role || 'member',
              plan: orgData.plan || 'free',
              inviteCode: orgData.inviteCode || '',
            });
          }
        }

        console.log('✅ Found workspaces:', workspaceList.length);
        setWorkspaces(workspaceList);
        setLoading(false);
      } catch (error) {
        console.error('Error loading workspaces:', error);
        setLoading(false);
      }
  };

  useEffect(() => {
    loadWorkspaces();
  }, [user]);

  const handleCreateWorkspace = async () => {
    if (!user || !orgName.trim()) {
      alert('Please enter a workspace name');
      return;
    }

    setCreating(true);
    try {
      await teamService.createOrganization(
        user.uid,
        orgName.trim(),
        {
          ownerName: user.displayName || user.email || 'User',
          ownerEmail: user.email || '',
        },
        userPlan
      );
      
      alert('Workspace created successfully!');
      setOrgName('');
      setShowCreateDialog(false);
      // Wait a moment for Firestore to update, then reload
      setTimeout(() => {
        loadWorkspaces();
      }, 1000);
    } catch (error) {
      console.error('Error creating workspace:', error);
      alert('Failed to create workspace: ' + (error as any).message);
    } finally {
      setCreating(false);
    }
  };

  const handleJoinWorkspace = async () => {
    if (!user || !joinCode.trim()) {
      alert('Please enter an invite code');
      return;
    }

    setJoining(true);
    try {
      const result = await teamService.joinTeamWithCode(
        joinCode.trim().toUpperCase(), // inviteCode first
        user.uid,
        user.displayName || user.email || 'User',
        user.email || ''
      );
      
      if (result.success) {
        alert('Joined workspace successfully!');
        setJoinCode('');
        setShowJoinDialog(false);
        // Wait a moment for Firestore to update, then reload
        setTimeout(() => {
          loadWorkspaces();
        }, 1000);
      } else {
        alert('Invalid invite code or workspace is full');
      }
    } catch (error) {
      console.error('Error joining workspace:', error);
      alert('Failed to join workspace: ' + (error as any).message);
    } finally {
      setJoining(false);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert('Invite code copied: ' + code);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Crown className="w-4 h-4 text-purple-600" />;
      case 'member': return <UserCheck className="w-4 h-4 text-blue-600" />;
      case 'viewer': return <Eye className="w-4 h-4 text-gray-600" />;
      default: return <Users className="w-4 h-4" />;
    }
  };

  const getRoleBadge = (role: string) => {
    const colors = {
      admin: 'bg-purple-100 text-purple-700',
      member: 'bg-blue-100 text-blue-700',
      viewer: 'bg-gray-100 text-gray-700',
    };
    return colors[role as keyof typeof colors] || colors.member;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading workspaces...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          )}
          <div>
            <h2 className="text-3xl font-bold flex items-center gap-2">
              <Building2 className="w-8 h-8 text-purple-600" />
              My Workspaces
            </h2>
            <p className="text-gray-600 mt-1">
              Create a new workspace or join an existing one
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          {/* Join Workspace Dialog */}
          <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Users className="w-4 h-4 mr-2" />
                Join Workspace
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Join a Workspace</DialogTitle>
                <DialogDescription>
                  Enter the invite code shared by your team admin
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Invite Code</label>
                  <Input
                    placeholder="e.g., ABC123"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    onKeyPress={(e) => e.key === 'Enter' && handleJoinWorkspace()}
                    className="uppercase font-mono text-lg"
                    maxLength={6}
                  />
                </div>
                
                <Button 
                  onClick={handleJoinWorkspace} 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={joining || !joinCode.trim()}
                >
                  {joining ? 'Joining...' : 'Join Workspace'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Create Workspace Dialog */}
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-purple-600 hover:bg-purple-700">
                <Plus className="w-4 h-4 mr-2" />
                Create New Workspace
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Workspace</DialogTitle>
                <DialogDescription>
                  Create a collaborative workspace for your team
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Workspace Name</label>
                  <Input
                    placeholder="e.g., Aryan's CA Office"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleCreateWorkspace()}
                  />
                </div>
                
                <Button 
                  onClick={handleCreateWorkspace} 
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  disabled={creating || !orgName.trim()}
                >
                  {creating ? 'Creating...' : 'Create Workspace'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Explanation Card */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="text-lg text-blue-900">💡 How Workspaces Work</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>• <strong>Separate Spaces:</strong> Each workspace is completely separate from your personal work</li>
            <li>• <strong>Team Collaboration:</strong> All members share invoices, customers, and data</li>
            <li>• <strong>Multiple Teams:</strong> Join multiple workspaces for different projects</li>
            <li>• <strong>Your Role Matters:</strong> Admins manage members, Members edit data, Viewers only read</li>
          </ul>
        </CardContent>
      </Card>

      {/* Workspace List */}
      {workspaces.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Building2 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Workspaces Yet</h3>
            <p className="text-gray-600 mb-6">Create your first workspace to start collaborating</p>
            <Button onClick={() => setShowCreateDialog(true)} size="lg">
              <Plus className="w-4 h-4 mr-2" />
              Create Workspace
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workspaces.map((workspace) => (
            <Card 
              key={workspace.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-purple-300"
              onClick={() => onSelectWorkspace(workspace.id)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-purple-600" />
                      {workspace.name}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      {workspace.memberCount} / {workspace.maxUsers} members
                    </CardDescription>
                  </div>
                  <Badge className={getRoleBadge(workspace.userRole)}>
                    <div className="flex items-center gap-1">
                      {getRoleIcon(workspace.userRole)}
                      {workspace.userRole}
                    </div>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Invite Code Display */}
                  <div className="p-2 bg-purple-50 rounded border border-purple-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-gray-600">Invite Code:</p>
                        <p className="font-mono font-bold text-purple-700 text-sm">{workspace.inviteCode || 'N/A'}</p>
                      </div>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyInviteCode(workspace.inviteCode);
                        }}
                        className="h-6 px-2"
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  
                  {/* Footer */}
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="capitalize">
                      {workspace.plan} Plan
                    </Badge>
                    <Button size="sm" variant="ghost" className="text-purple-600">
                      Enter Workspace
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
