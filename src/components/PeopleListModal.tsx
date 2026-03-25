import { X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";

interface Person {
  id: string;
  name: string;
  badge: string;
  time: string;
  status: string;
}

interface PeopleListModalProps {
  open: boolean;
  onClose: () => void;
  people: Person[];
  handleStatusChange: (personId: string, newStatus: 'inside' | 'exited' | 'safe') => void;
}

export function PeopleListModal({ open, onClose, people, handleStatusChange }: PeopleListModalProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'safe': return 'bg-green-600';
      case 'exited': return 'bg-blue-600';
      default: return 'bg-orange-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'safe': return 'Safe';
      case 'exited': return 'Exited';
      default: return 'Inside';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#2d3d52] border-slate-700 text-white max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">People Still Inside Building</DialogTitle>
          <DialogDescription className="text-sm text-slate-400">List of individuals currently in the building.</DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {people.map((person) => (
            <div 
              key={person.id} 
              className="bg-[#1e2a3a] rounded-lg p-4 flex items-center justify-between border border-slate-700/50"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="w-10 h-10 bg-slate-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {person.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1">
                  <div className="font-semibold">{person.name}</div>
                  <div className="text-sm text-slate-400">Badge: {person.badge}</div>
                </div>
                <div className="text-slate-400 text-sm">{person.time}</div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(person.status)}`}>
                    {getStatusText(person.status)}
                  </span>
                  <select
                    value={person.status}
                    onChange={(e) => handleStatusChange(person.id, e.target.value as any)}
                    className="bg-[#0f1923] text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:border-slate-600 focus:outline-none text-sm"
                  >
                    <option value="inside">Inside</option>
                    <option value="exited">Exited</option>
                    <option value="safe">Safe</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}