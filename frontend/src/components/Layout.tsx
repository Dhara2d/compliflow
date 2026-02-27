import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, ListTodo, LogOut, Settings as SettingsIcon } from 'lucide-react';

export default function Layout() {
    const { user, logout, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <div className="p-8">Loading...</div>;
    if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

    const navItems = [
        { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
        { label: 'Issues', path: '/issues', icon: <ListTodo size={20} /> },
    ];

    if (user.role === 'admin') {
        navItems.push({ label: 'Settings', path: '/settings', icon: <SettingsIcon size={20} /> });
    }

    return (
        <div className="flex h-screen bg-background">
            {/* Sidebar */}
            <div className="w-64 bg-card border-r border-border flex flex-col">
                <div className="h-16 flex items-center px-6 border-b border-border">
                    <h1 className="text-xl font-bold tracking-tight text-primary">Compliflow</h1>
                </div>

                <div className="flex-1 py-6 px-3 space-y-1.5">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all font-medium ${isActive
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                            >
                                {item.icon}
                                {item.label}
                            </Link>
                        )
                    })}
                </div>

                <div className="p-4 border-t border-border">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold shadow-sm">
                            {user.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{user.email}</p>
                            <p className="text-xs text-muted-foreground truncate capitalize">{user.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 py-2.5 rounded-md transition-colors font-medium border border-transparent hover:border-destructive/20"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden bg-muted/20">
                <header className="h-16 bg-card border-b border-border flex shrink-0 items-center px-8 shadow-sm">
                    <h2 className="text-lg font-semibold text-foreground capitalize tracking-tight">
                        {location.pathname === '/' ? 'Dashboard' : location.pathname.replace('/', '')}
                    </h2>
                </header>
                <main className="flex-1 overflow-auto p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
