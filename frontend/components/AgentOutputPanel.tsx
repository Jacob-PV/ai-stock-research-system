import { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface AgentOutputPanelProps {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  status?: 'approved' | 'vetoed';
}

export function AgentOutputPanel({ title, icon: Icon, children, status }: AgentOutputPanelProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          status === 'approved' ? 'bg-emerald-100' :
          status === 'vetoed' ? 'bg-rose-100' :
          'bg-blue-100'
        }`}>
          <Icon className={`w-5 h-5 ${
            status === 'approved' ? 'text-emerald-600' :
            status === 'vetoed' ? 'text-rose-600' :
            'text-blue-600'
          }`} />
        </div>
        <h2 className="font-sans text-xl font-semibold text-slate-900">{title}</h2>
      </div>
      <div>
        {children}
      </div>
    </Card>
  );
}

