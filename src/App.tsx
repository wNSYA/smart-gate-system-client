import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { DashboardCard } from "./components/DashboardCard";
import { PeopleListModal } from "./components/PeopleListModal";
import { 
  Shield, 
  Users, 
  DoorOpen, 
  Building, 
  AlertCircle, 
  CheckCircle,
  Check,
  X 
} from "lucide-react";

// Mock data
const mockPeople = [
  { id: '1', name: 'John Doe', badge: 'A001', time: '09:15 AM', status: 'inside' },
  { id: '2', name: 'Jane Smith', badge: 'A002', time: '09:12 AM', status: 'inside' },
  { id: '3', name: 'Robert Johnson', badge: 'A003', time: '09:10 AM', status: 'inside' },
  { id: '4', name: 'Maria Garcia', badge: 'A004', time: '09:05 AM', status: 'inside' },
  { id: '5', name: 'David Lee', badge: 'A005', time: '09:00 AM', status: 'inside' },
  { id: '6', name: 'Sarah Wilson', badge: 'A006', time: '08:55 AM', status: 'inside' },
  { id: '7', name: 'Michael Brown', badge: 'A007', time: '08:50 AM', status: 'inside' },
  { id: '8', name: 'Emma Davis', badge: 'A008', time: '08:45 AM', status: 'inside' },
  { id: '9', name: 'James Miller', badge: 'A009', time: '08:40 AM', status: 'inside' },
  { id: '10', name: 'Linda Martinez', badge: 'A010', time: '08:35 AM', status: 'inside' },
  { id: '11', name: 'William Anderson', badge: 'A011', time: '08:30 AM', status: 'inside' },
  { id: '12', name: 'Jennifer Taylor', badge: 'A012', time: '08:25 AM', status: 'inside' },
  { id: '13', name: 'Richard Thomas', badge: 'A013', time: '08:20 AM', status: 'inside' },
  { id: '14', name: 'Patricia Moore', badge: 'A014', time: '08:15 AM', status: 'inside' },
  { id: '15', name: 'Christopher Jackson', badge: 'A015', time: '08:10 AM', status: 'inside' },
];

export default function App() {
  // D-01: Gate status (normal, emergency open, emergency closed)
  const [gateStatus, setGateStatus] = useState<'normal' | 'emergency open' | 'emergency closed'>('emergency open');
  
  // D-02: Building occupancy
  const buildingOccupancy = 156;
  
  // D-03: Residents that already left
  const residentsLeft = 89;
  
  // D-04: Building status (normal, fire, earthquake, intruder)
  const [buildingStatus, setBuildingStatus] = useState<'normal' | 'fire' | 'earthquake' | 'intruder'>('fire');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [people, setPeople] = useState(mockPeople);

  const handleStatusChange = (personId: string, newStatus: 'inside' | 'exited' | 'safe') => {
    setPeople(prev => prev.map(person => 
      person.id === personId ? { ...person, status: newStatus } : person
    ));
  };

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

  const getGateStatusColor = () => {
    if (gateStatus === 'normal') return 'success';
    return 'danger';
  };

  const getBuildingStatusColor = () => {
    if (buildingStatus === 'normal') return 'success';
    return 'danger';
  };

  const getBuildingStatusText = () => {
    return buildingStatus.charAt(0).toUpperCase() + buildingStatus.slice(1);
  };

  const getGateStatusText = () => {
    return gateStatus.charAt(0).toUpperCase() + gateStatus.slice(1);
  };

  return (
    <div className="h-screen flex bg-[#0f1923]">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        <main className="flex-1 overflow-y-auto p-8">
          <h1 className="text-white text-3xl font-bold mb-8">Access Control Dashboard</h1>
          
          {/* Dashboard Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <DashboardCard
              title="Gate Status (D-01)"
              value={getGateStatusText()}
              icon={<Shield className="w-8 h-8" />}
              status={getGateStatusColor()}
            />
            
            <DashboardCard
              title="Building Occupancy (D-02)"
              value={buildingOccupancy}
              icon={<Users className="w-8 h-8" />}
              status="normal"
            />
            
            <DashboardCard
              title="Residents That Already Left (D-03)"
              value={residentsLeft}
              icon={<DoorOpen className="w-8 h-8" />}
              status="success"
            />
            
            <DashboardCard
              title="Building Status (D-04)"
              value={getBuildingStatusText()}
              icon={buildingStatus === 'normal' ? <CheckCircle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
              status={getBuildingStatusColor()}
            />
          </div>

          {/* People List - Only shown when gate status is emergency */}
          {gateStatus !== 'normal' && (
            <div className="bg-[#2d3d52] rounded-2xl p-6 border border-slate-700/50">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-white text-xl font-semibold">People Still Inside Building</h2>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-slate-400 text-sm">Gate Status:</label>
                    <select
                      value={gateStatus}
                      onChange={(e) => setGateStatus(e.target.value as any)}
                      className="bg-[#1e2a3a] text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:border-slate-600 focus:outline-none text-sm"
                    >
                      <option value="normal">Normal</option>
                      <option value="emergency open">Emergency Open</option>
                      <option value="emergency closed">Emergency Closed</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-slate-400 text-sm">Building Status:</label>
                    <select
                      value={buildingStatus}
                      onChange={(e) => setBuildingStatus(e.target.value as any)}
                      className="bg-[#1e2a3a] text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:border-slate-600 focus:outline-none text-sm"
                    >
                      <option value="normal">Normal</option>
                      <option value="fire">Fire</option>
                      <option value="earthquake">Earthquake</option>
                      <option value="intruder">Intruder</option>
                    </select>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    View Full List ({mockPeople.length})
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                {people.slice(0, 5).map((person) => (
                  <div 
                    key={person.id} 
                    className="bg-[#1e2a3a] rounded-lg p-4 flex items-center justify-between border border-slate-700/50"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-10 h-10 bg-slate-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {person.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex-1">
                        <div className="text-white font-semibold">{person.name}</div>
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
              
              {mockPeople.length > 5 && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="w-full mt-4 py-3 bg-[#1e2a3a] text-white rounded-lg hover:bg-[#253544] transition-colors border border-slate-700/50"
                >
                  Show {mockPeople.length - 5} more people
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      <PeopleListModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        people={people}
        handleStatusChange={handleStatusChange}
      />
    </div>
  );
}