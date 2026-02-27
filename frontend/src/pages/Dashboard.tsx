import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { io } from 'socket.io-client';

export default function Dashboard() {
    const [stats, setStats] = useState<any>(null);
    const [issues, setIssues] = useState<any[]>([]);

    const fetchStats = async () => {
        try {
            const [slaRes, issuesRes] = await Promise.all([
                api.get('/issues/sla/stats'),
                api.get('/issues')
            ]);
            setStats(slaRes.data);
            setIssues(issuesRes.data);
        } catch (err) {
            console.error('Failed to fetch stats', err);
        }
    };

    useEffect(() => {
        fetchStats();

        const tenantId = localStorage.getItem('tenantId');
        const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const socket = io(socketUrl, { query: { tenantId } });

        socket.on('issue_created', () => fetchStats());
        socket.on('issue_updated', () => fetchStats());
        socket.on('issue_deleted', () => fetchStats());
        socket.on('sla_breached', () => fetchStats());

        return () => {
            socket.disconnect();
        };
    }, []);

    if (!stats) return <div>Loading dashboard...</div>;

    const stateDistribution = issues.reduce((acc, issue) => {
        const stateName = issue.workflowState?.name || 'Unknown';
        acc[stateName] = (acc[stateName] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const pieData = Object.keys(stateDistribution).map(key => ({
        name: key,
        value: stateDistribution[key]
    }));

    const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

    const categoryData = stats.categoryBreakdown?.map((c: any) => ({
        name: c.category,
        value: c.count
    })) || [];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><CheckCircle size={24} /></div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Total Issues</p>
                            <p className="text-2xl font-bold tracking-tight text-foreground">{stats.total}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><Clock size={24} /></div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Unresolved</p>
                            <p className="text-2xl font-bold tracking-tight text-foreground">{stats.total - stats.resolved}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-red-50 text-red-600 rounded-lg"><AlertTriangle size={24} /></div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">SLA Breach</p>
                            <p className="text-2xl font-bold tracking-tight text-destructive flex items-baseline gap-2">
                                {stats.overdue}
                                <span className="text-sm font-medium text-red-400">({stats.breachPercentage}%)</span>
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><Clock size={24} /></div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Avg. Resolution</p>
                            <p className="text-2xl font-bold tracking-tight text-foreground">
                                {stats.averageResolutionTimeHours} <span className="text-sm font-normal text-muted-foreground">hrs</span>
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Issues by Workflow State</CardTitle>
                        <CardDescription>Breakdown of issues across stages</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="hsl(var(--background))"
                                        strokeWidth={2}
                                    >
                                        {pieData.map((_item: { name: string; value: number }, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: '0.5rem', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }}
                                    />
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Issues by Category</CardTitle>
                        <CardDescription>Breakdown of issues by assigned category</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={categoryData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="hsl(var(--background))"
                                        strokeWidth={2}
                                    >
                                        {categoryData.map((_: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: '0.5rem', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }}
                                    />
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
