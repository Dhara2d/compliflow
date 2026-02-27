import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { io } from 'socket.io-client';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';

const CountdownTimer = ({ targetDate }: { targetDate: string }) => {
    const [timeLeft, setTimeLeft] = useState<{ days: number, hours: number, minutes: number, seconds: number } | null>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            const difference = new Date(targetDate).getTime() - new Date().getTime();
            if (difference > 0) {
                setTimeLeft({
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60)
                });
            } else {
                setTimeLeft(null);
                clearInterval(interval);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [targetDate]);

    if (!timeLeft) return <span>SLA Breached</span>;

    const parts = [];
    if (timeLeft.days > 0) parts.push(`${timeLeft.days}d`);
    if (timeLeft.hours > 0) parts.push(`${timeLeft.hours}h`);
    if (timeLeft.minutes > 0) parts.push(`${timeLeft.minutes}m`);
    parts.push(`${timeLeft.seconds}s`);

    return <span>{parts.join(' ')} left</span>;
};

export default function Issues() {
    const { user } = useAuth();
    const [issues, setIssues] = useState<any[]>([]);
    const [states, setStates] = useState<any[]>([]);

    // New Issue Form State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newDescription, setNewDescription] = useState('');
    const [newCategory, setNewCategory] = useState('');
    const [newDueDate, setNewDueDate] = useState('');

    const [expandedIssueIds, setExpandedIssueIds] = useState<string[]>([]);
    const [auditLogs, setAuditLogs] = useState<Record<string, any[]>>({});

    const fetchData = async () => {
        try {
            const [issuesRes, statesRes] = await Promise.all([
                api.get('/issues'),
                api.get('/workflows/states')
            ]);
            setIssues(issuesRes.data);
            setStates(statesRes.data);
        } catch (err) {
            console.error('Failed to fetch data', err);
        }
    };

    useEffect(() => {
        fetchData();

        const tenantId = localStorage.getItem('tenantId');
        const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const socket = io(socketUrl, { query: { tenantId } });

        socket.on('issue_created', () => fetchData());
        socket.on('issue_updated', () => fetchData());
        socket.on('issue_deleted', () => fetchData());

        return () => {
            socket.disconnect();
        };
    }, []);

    const handleStateChange = async (issueId: string, newStateId: string) => {
        try {
            await api.put(`/issues/${issueId}`, { workflowState: newStateId });
            fetchData(); // immediately fetch or rely on socket
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to update workflow state');
        }
    };

    const handleCreateIssue = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/issues', {
                title: newTitle,
                description: newDescription,
                category: newCategory,
                dueDate: newDueDate || undefined
            });
            setIsCreateModalOpen(false);
            setNewTitle('');
            setNewDescription('');
            setNewCategory('');
            setNewDueDate('');
            fetchData();
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create issue');
        }
    };

    const generateSummary = async (issueId: string) => {
        try {
            await api.post(`/ai/issue/${issueId}/summarize`);
            alert("AI Summary generated successfully!");
            fetchData();
        } catch (err) {
            alert("Failed to generate summary");
        }
    };

    const toggleAudit = async (issueId: string) => {
        if (expandedIssueIds.includes(issueId)) {
            setExpandedIssueIds(prev => prev.filter(id => id !== issueId));
        } else {
            setExpandedIssueIds(prev => [...prev, issueId]);
            if (!auditLogs[issueId]) {
                try {
                    const res = await api.get(`/audit/issue/${issueId}`);
                    setAuditLogs(prev => ({ ...prev, [issueId]: res.data }));
                } catch (err) {
                    console.error('Failed to fetch audit logs', err);
                }
            }
        }
    };

    const getReadableLog = (log: any) => {
        if (log.action === 'CREATED') {
            const catStr = log.newValue?.category ? ` in category '${log.newValue.category}'` : '';
            return `Issue '${log.newValue?.title}' was created${catStr}.`;
        }
        if (log.action === 'DELETED') return 'Issue was deleted.';

        if (log.action === 'UPDATED') {
            const changes = [];
            const prev = log.previousValue || {};
            const next = log.newValue || {};

            // Compare specific known fields
            if (prev.title !== next.title) changes.push(`Title changed to '${next.title}'`);

            // workflowState might be an object on next, and string on prev due to population
            const prevWsf = typeof prev.workflowState === 'object' ? prev.workflowState?._id : prev.workflowState;
            const nextWsf = typeof next.workflowState === 'object' ? next.workflowState?._id : next.workflowState;

            if (prevWsf !== nextWsf) {
                const prevName = states.find((s: any) => s._id === prevWsf)?.name || 'an unknown state';
                const nextName = states.find((s: any) => s._id === nextWsf)?.name || 'a new state';
                changes.push(`State updated from '${prevName}' to '${nextName}'`);
            }

            if (prev.isOverdue !== next.isOverdue) {
                changes.push(`SLA Status changed to ${next.isOverdue ? 'Breached' : 'On Time'}`);
            }

            if (changes.length > 0) return changes.join(', ');
            return 'General details updated.';
        }
        return `Action: ${log.action}`;
    };

    return (
        <Card>
            <CardContent className="p-0 overflow-hidden">
                <div className="p-4 border-b border-border flex justify-between items-center bg-muted/10">
                    <h2 className="text-lg font-semibold text-foreground tracking-tight">Issue Tracking</h2>
                    <Button size="sm" onClick={() => setIsCreateModalOpen(true)}>Create New Issue</Button>
                </div>

                {isCreateModalOpen && (
                    <div className="p-4 border-b border-border bg-card">
                        <form onSubmit={handleCreateIssue} className="flex flex-wrap items-end gap-3">
                            <div className="flex-1 min-w-[200px] space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Title</label>
                                <input required value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="E.g. Safety Protocol Update" />
                            </div>
                            <div className="flex-1 min-w-[200px] space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Category</label>
                                <select required value={newCategory} onChange={e => setNewCategory(e.target.value)} className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                                    <option value="" disabled>Select Category</option>
                                    <option value="Safety">Safety</option>
                                    <option value="Compliance">Compliance</option>
                                    <option value="Maintenance">Maintenance</option>
                                    <option value="Quality">Quality</option>
                                </select>
                            </div>
                            <div className="flex-1 min-w-[200px] space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Due Date</label>
                                <input type="datetime-local" value={newDueDate} onChange={e => setNewDueDate(e.target.value)} className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
                            </div>
                            <div className="w-full space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Description</label>
                                <textarea required value={newDescription} onChange={e => setNewDescription(e.target.value)} className="w-full flex min-h-[60px] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="Describe the issue..." />
                            </div>
                            <div className="w-full flex justify-end gap-2 mt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                                <Button type="submit" size="sm">Submit Issue</Button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="overflow-x-auto overflow-y-hidden">
                    <table className="min-w-full divide-y border-b border-border">
                        <thead className="bg-muted">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Title</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Category</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">State</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Due Date</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">SLA Status</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider min-w-[300px]">Root Cause (AI)</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider min-w-[200px]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-card divide-y divide-border">
                            {issues.map((issue) => (
                                <React.Fragment key={issue._id}>
                                    <tr className="hover:bg-muted/50 transition-colors">
                                        <td className="px-6 py-5">
                                            <div className="text-sm font-semibold text-foreground">{issue.title}</div>
                                            <div className="text-sm text-muted-foreground truncate max-w-xs">{issue.description}</div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <Badge variant="outline" className="capitalize">
                                                {issue.category || 'Uncategorized'}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-5">
                                            {user?.role === 'admin' ? (
                                                <select
                                                    className="text-sm rounded-md border-input bg-background px-3 py-1.5 shadow-sm focus:border-primary focus:ring focus:ring-primary/20 transition-all font-medium"
                                                    value={issue.workflowState?._id || ''}
                                                    onChange={(e) => handleStateChange(issue._id, e.target.value)}
                                                >
                                                    {states.map(state => (
                                                        <option key={state._id} value={state._id}>{state.name}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <Badge variant="secondary">
                                                    {issue.workflowState?.name || 'Unknown'}
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 text-sm font-medium text-muted-foreground">
                                            {issue.dueDate ? new Date(issue.dueDate).toLocaleDateString() : 'N/A'}
                                        </td>
                                        <td className="px-6 py-5">
                                            {issue.isOverdue ? (
                                                <Badge variant="destructive">
                                                    SLA Breached
                                                </Badge>
                                            ) : (
                                                <div className="flex flex-col gap-1 items-start">
                                                    <Badge variant="success">
                                                        On Time
                                                    </Badge>
                                                    {issue.dueDate && (
                                                        <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                                                            <CountdownTimer targetDate={issue.dueDate} />
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 max-w-[300px]">
                                            {issue.rootCauseSummaries?.length > 0 ? (
                                                <div className="text-sm text-foreground border-l-2 border-primary pl-3 italic py-1 bg-muted/30 rounded-r-md truncate whitespace-normal">
                                                    {issue.rootCauseSummaries[issue.rootCauseSummaries.length - 1].text}
                                                </div>
                                            ) : (
                                                <span className="text-sm text-muted-foreground italic">No summary</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 min-w-[200px]">
                                            <div className="flex gap-2 whitespace-nowrap">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => generateSummary(issue._id)}
                                                >
                                                    Analyze
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => toggleAudit(issue._id)}
                                                >
                                                    {expandedIssueIds.includes(issue._id) ? 'Hide Audit' : 'Show Audit'}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                    {
                                        expandedIssueIds.includes(issue._id) && (
                                            <tr className="bg-muted/10 border-b border-border transition-all">
                                                <td colSpan={7} className="px-6 py-4">
                                                    <div className="text-sm font-semibold mb-3 text-foreground tracking-tight">Immutable Audit Trail</div>
                                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                                        {auditLogs[issue._id]?.length ? auditLogs[issue._id].map(log => (
                                                            <div key={log._id} className="text-xs text-muted-foreground bg-background border border-border p-3 rounded-md shadow-sm">
                                                                <span className="font-bold text-primary">{log.action}</span> tracking by <span className="font-medium text-foreground">{log.userId?.email || 'System'}</span> at {new Date(log.createdAt).toLocaleString()}<br />
                                                                <div className="mt-2 p-3 bg-muted/20 rounded-md border border-border">
                                                                    <span className="text-foreground font-medium">{getReadableLog(log)}</span>
                                                                </div>
                                                            </div>
                                                        )) : <div className="text-xs text-muted-foreground italic flex items-center justify-center py-4 bg-background border border-border rounded-md shadow-sm">No audit logs found</div>}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    }
                                </React.Fragment>
                            ))}
                            {issues.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground font-medium">
                                        No issues found. Let's create one using the API.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    );
}
