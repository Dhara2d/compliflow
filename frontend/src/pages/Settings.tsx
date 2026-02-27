import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import WorkflowDesigner from '../components/WorkflowDesigner';
import { LayoutGrid, List } from 'lucide-react';

export default function Settings() {
    const [states, setStates] = useState<any[]>([]);
    const [roles, setRoles] = useState<any[]>([]);
    const [transitions, setTransitions] = useState<any[]>([]);

    // new state form
    const [newStateName, setNewStateName] = useState('');

    // new transition form
    const [fromStateId, setFromStateId] = useState('');
    const [toStateId, setToStateId] = useState('');
    const [allowedRoles, setAllowedRoles] = useState<string[]>([]);
    const [viewMode, setViewMode] = useState<'list' | 'visual'>('visual');

    const fetchData = async () => {
        try {
            const [statesRes, rolesRes, transRes] = await Promise.all([
                api.get('/workflows/states'),
                api.get('/roles'),
                api.get('/workflows/transitions')
            ]);
            setStates(statesRes.data);
            setRoles(rolesRes.data);
            setTransitions(transRes.data);
        } catch (err) {
            console.error('Failed to load settings data', err);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreateState = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/workflows/states', { name: newStateName });
            setNewStateName('');
            fetchData();
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create state');
        }
    };

    const handleCreateTransition = async (e: React.FormEvent) => {
        e.preventDefault();

        if (allowedRoles.length === 0) {
            alert('Please select at least one allowed role for this transition.');
            return;
        }

        try {
            await api.post('/workflows/transitions', {
                fromState: fromStateId,
                toState: toStateId,
                allowedRoles
            });
            setFromStateId('');
            setToStateId('');
            setAllowedRoles([]);
            fetchData();
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create transition');
        }
    };

    const toggleRoleSelection = (roleId: string) => {
        setAllowedRoles(prev =>
            prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
        );
    };
    const handleVisualConnect = async (fromId: string, toId: string, allowedRolesFromDesigner: string[]) => {
        try {
            await api.post('/workflows/transitions', {
                fromState: fromId,
                toState: toId,
                allowedRoles: allowedRolesFromDesigner
            });
            fetchData();
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create transition');
        }
    };
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Workflow States</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form onSubmit={handleCreateState} className="flex gap-2 items-end">
                            <div className="flex-1 space-y-1">
                                <Label>New State Name</Label>
                                <Input value={newStateName} onChange={e => setNewStateName(e.target.value)} required placeholder="e.g. In Progress" />
                            </div>
                            <Button type="submit">Create</Button>
                        </form>
                        <div className="flex flex-wrap gap-2 mt-4">
                            {states.map(state => (
                                <Badge key={state._id} variant="secondary" className="px-3 py-1 font-medium text-sm">
                                    {state.name}
                                </Badge>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>Workflow Transitions</CardTitle>
                        <div className="flex bg-muted p-1 rounded-md">
                            <Button
                                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                                size="sm"
                                className="h-8 px-3"
                                onClick={() => setViewMode('list')}
                            >
                                <List size={16} className="mr-2" /> List
                            </Button>
                            <Button
                                variant={viewMode === 'visual' ? 'secondary' : 'ghost'}
                                size="sm"
                                className="h-8 px-3"
                                onClick={() => setViewMode('visual')}
                            >
                                <LayoutGrid size={16} className="mr-2" /> Designer
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {viewMode === 'visual' ? (
                            <div className="space-y-4">
                                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-md text-sm flex items-start gap-2">
                                    <span className="font-bold">Pro Tip:</span>
                                    Drag a connection from one state to another to create a transition.
                                    It will use the roles you have selected in the form below.
                                </div>
                                <WorkflowDesigner
                                    states={states}
                                    transitions={transitions}
                                    roles={roles}
                                    onTransitionCreate={handleVisualConnect}
                                />
                            </div>
                        ) : (
                            <div className="mt-6 space-y-2 max-h-[500px] overflow-y-auto pr-2">
                                <Label>Configured Transitions</Label>
                                {transitions.length === 0 && <p className="text-sm text-muted-foreground italic p-4 text-center">No transitions configured yet.</p>}
                                {transitions.map(t => (
                                    <div key={t._id} className="text-sm p-3 bg-muted/50 rounded-md border border-border flex justify-between items-center transition-colors hover:bg-muted">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="font-semibold">{t.fromState?.name || 'Unknown'}</Badge>
                                            <span className="text-muted-foreground">→</span>
                                            <Badge variant="outline" className="font-semibold">{t.toState?.name || 'Unknown'}</Badge>
                                        </div>
                                        <div className="flex gap-1">
                                            {t.allowedRoles?.map((r: any) => (
                                                <Badge key={r._id} variant="secondary" className="text-xs bg-background">{r.name}</Badge>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="pt-6 border-t">
                            <h3 className="text-sm font-semibold mb-4">Transition Setup & Role Permissions</h3>
                            <form onSubmit={handleCreateTransition} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>From State</Label>
                                        <select
                                            className="w-full text-sm rounded-md border-input bg-background px-3 py-2 shadow-sm focus:border-primary focus:ring focus:ring-primary/20"
                                            value={fromStateId} onChange={e => setFromStateId(e.target.value)} required>
                                            <option value="">Select State</option>
                                            {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>To State</Label>
                                        <select
                                            className="w-full text-sm rounded-md border-input bg-background px-3 py-2 shadow-sm focus:border-primary focus:ring focus:ring-primary/20"
                                            value={toStateId} onChange={e => setToStateId(e.target.value)} required>
                                            <option value="">Select State</option>
                                            {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Allowed Roles (Applied to Designer connections too)</Label>
                                    <div className="flex flex-wrap gap-4 pt-1 border rounded-md p-3 bg-card shadow-sm">
                                        {roles.map(role => (
                                            <label key={role._id} className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-input text-primary focus:ring-primary/30"
                                                    checked={allowedRoles.includes(role._id)}
                                                    onChange={() => toggleRoleSelection(role._id)}
                                                />
                                                <span className="capitalize font-medium">{role.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                                <Button type="submit" className="w-full">Create Transition (Manual)</Button>
                            </form>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
