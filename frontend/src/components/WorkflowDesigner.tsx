import React, { useMemo, useCallback } from 'react';
import {
    ReactFlow,
    Background,
    Controls,
    type Connection,
    type Edge,
    type Node,
    useNodesState,
    useEdgesState,
    MarkerType,
    ConnectionLineType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface WorkflowDesignerProps {
    states: any[];
    transitions: any[];
    roles: any[];
    onTransitionCreate: (fromStateId: string, toStateId: string, allowedRoles: string[]) => void;
}

const WorkflowDesigner: React.FC<WorkflowDesignerProps> = ({ states, transitions, roles, onTransitionCreate }) => {
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    const [pendingConnection, setPendingConnection] = React.useState<{ source: string, target: string } | null>(null);
    const [selectedRoles, setSelectedRoles] = React.useState<string[]>([]);

    const initialNodes: Node[] = useMemo(() => {
        return states.map((state, index) => ({
            id: state._id,
            data: { label: state.name },
            position: { x: (index % 3) * 200, y: Math.floor(index / 3) * 150 },
            style: {
                background: 'hsl(var(--card))',
                color: 'hsl(var(--foreground))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                padding: '10px',
                fontSize: '12px',
                fontWeight: '600',
                width: 150,
                textAlign: 'center',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            },
        }));
    }, [states]);

    const initialEdges: Edge[] = useMemo(() => {
        return transitions.map((t) => ({
            id: t._id,
            source: t.fromState?._id || t.fromState,
            target: t.toState?._id || t.toState,
            type: 'smoothstep',
            label: t.allowedRoles?.map((r: any) => r.name).join(', '),
            markerEnd: {
                type: MarkerType.ArrowClosed,
                color: '#4f46e5',
            },
            style: { stroke: '#4f46e5', strokeWidth: 2 },
            labelStyle: { fill: '#6366f1', fontWeight: 700, fontSize: 10 },
            labelBgStyle: { fill: 'hsl(var(--background))', fillOpacity: 0.8 },
            labelBgPadding: [2, 4],
            labelBgBorderRadius: 4,
        }));
    }, [transitions]);

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    // Update nodes/edges when props change
    React.useEffect(() => {
        setNodes(initialNodes);
        setEdges(initialEdges);
    }, [initialNodes, initialEdges, setNodes, setEdges]);

    const onConnect = useCallback(
        (params: Connection) => {
            if (params.source && params.target) {
                setPendingConnection({ source: params.source, target: params.target });
                setSelectedRoles([]);
                setIsModalOpen(true);
            }
        },
        []
    );

    const handleConfirmSelection = () => {
        if (pendingConnection && selectedRoles.length > 0) {
            onTransitionCreate(pendingConnection.source, pendingConnection.target, selectedRoles);
            setIsModalOpen(false);
            setPendingConnection(null);
            setSelectedRoles([]);
        } else {
            alert('Please select at least one role.');
        }
    };

    const toggleRole = (roleId: string) => {
        setSelectedRoles(prev =>
            prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
        );
    };

    return (
        <div style={{ width: '100%', height: '500px', border: '1px solid hsl(var(--border))', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                connectionLineType={ConnectionLineType.SmoothStep}
                fitView
            >
                <Background />
                <Controls />
            </ReactFlow>

            {isModalOpen && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
                    <div className="bg-card w-full max-w-md border border-border rounded-xl shadow-2xl p-6 space-y-4">
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold">Select Allowed Roles</h3>
                            <p className="text-sm text-muted-foreground">
                                Who should be allowed to perform this transition?
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2">
                            {roles.map(role => (
                                <label key={role._id} className="flex items-center gap-3 p-3 rounded-lg border border-transparent hover:border-border hover:bg-muted/50 transition-all cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded border-input text-primary focus:ring-primary/30"
                                        checked={selectedRoles.includes(role._id)}
                                        onChange={() => toggleRole(role._id)}
                                    />
                                    <span className="font-medium capitalize text-sm">{role.name}</span>
                                </label>
                            ))}
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmSelection}
                                className="flex-1 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                            >
                                Create Transition
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WorkflowDesigner;
