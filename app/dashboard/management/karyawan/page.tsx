"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, Trash2, Users, ArrowLeft, Pencil, CheckCircle2, X, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import Link from "next/link";
import { toast } from "sonner";

interface Employee {
  employeeNo: string;
  name: string;
  gender: string;
  photo_path: string | null;
}

export default function ManagementKaryawanPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Edit State
  const [editOpen, setEditOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editForm, setEditForm] = useState({ name: "", gender: "" });
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete State
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingEmp, setDeletingEmp] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getAuthToken = () => {
    return document.cookie.split("; ").find((row) => row.startsWith("token="))?.split("=")[1];
  };

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/employees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setEmployees(await res.json());
    } catch (err) { console.error(err); }
    setLoading(false);
  }, []);

  const handleDeleteClick = (emp: Employee) => {
    setDeletingEmp(emp);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingEmp) return;
    setIsDeleting(true);
    const id = toast.loading(`Menghapus ${deletingEmp.name}...`);

    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/employees/${deletingEmp.employeeNo}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        toast.success("Karyawan berhasil dihapus dari Database dan Hardware", { id });
        setDeleteOpen(false);
        fetchEmployees();
      } else {
        toast.error("Gagal menghapus karyawan", { id });
      }
    } catch (err) {
      toast.error("Terjadi kesalahan jaringan", { id });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (emp: Employee) => {
    setEditingEmp(emp);
    setEditForm({ name: emp.name, gender: emp.gender });
    setEditOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    
    setIsUpdating(true);
    const toastId = toast.loading("Memperbarui data...");

    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/employees/${editingEmp.employeeNo}`, {
        method: "PATCH",
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(editForm),
      });

      if (res.ok) {
        toast.success("Data berhasil diperbarui ke Database dan Hardware!", { id: toastId });
        setEditOpen(false);
        fetchEmployees();
      } else {
        toast.error("Gagal memperbarui data", { id: toastId });
      }
    } catch (err) {
      toast.error("Kesalahan jaringan", { id: toastId });
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const filtered = employees.filter(e => 
    e.name.toLowerCase().includes(search.toLowerCase()) || 
    e.employeeNo.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
           <Link href="/dashboard/kontrol-akses/karyawan">
             <Button variant="ghost" size="icon" className="text-zinc-500 hover:text-white bg-zinc-900/50 border border-zinc-800 rounded-xl">
               <ArrowLeft size={18} />
             </Button>
           </Link>
           <div>
              <h2 className="text-2xl font-bold text-white tracking-tight uppercase flex items-center gap-3">
                <Users className="text-blue-500" /> Manajemen Database Karyawan
              </h2>
              <p className="text-zinc-500 text-xs font-medium uppercase tracking-widest mt-0.5">Total Terdaftar: {employees.length} Orang</p>
           </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-[#1a2233] p-4 border border-zinc-800 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between shadow-lg">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-blue-400 transition-colors" />
          <Input 
            placeholder="Cari Nama Karyawan..." 
            className="pl-10 bg-zinc-950 border-zinc-800 text-sm focus:ring-blue-500 py-6 rounded-xl text-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 py-2 px-4 rounded-lg font-mono tracking-widest">
          MASTER LIST
        </Badge>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-xl overflow-hidden">
        <table className="w-full text-left">
           <thead>
              <tr className="text-zinc-500 text-[11px] uppercase tracking-widest bg-zinc-900/50 border-b border-zinc-800 font-bold">
                 <th className="py-4 pl-6 w-24">Profil</th>
                 <th className="py-4">Nama Lengkap</th>
                 <th className="py-4">Gender</th>
                 <th className="py-4 text-center">Status Hardware</th>
                 <th className="py-4 text-right pr-6">Aksi Manajemen</th>
              </tr>
           </thead>
           <tbody className="divide-y divide-zinc-800/30">
              {filtered.map((emp) => (
                <tr key={emp.employeeNo} className="group hover:bg-zinc-800/20 transition-all border-l-2 border-l-transparent hover:border-l-blue-500">
                  <td className="py-4 pl-6">
                    <Avatar className="h-10 w-10 border-2 border-zinc-800 shadow-lg ring-2 ring-zinc-900">
                      <AvatarImage src={emp.photo_path ? `${process.env.NEXT_PUBLIC_API_URL}${emp.photo_path}` : ""} />
                      <AvatarFallback className="bg-zinc-800 text-xs font-bold">{emp.name?.substring(0,1)}</AvatarFallback>
                    </Avatar>
                  </td>
                  <td className="py-4">
                    <p className="text-sm font-bold text-zinc-200 group-hover:text-white">{emp.name}</p>
                  </td>
                  <td className="py-4">
                    <Badge variant="outline" className="text-[10px] uppercase bg-zinc-900 border-zinc-800 text-zinc-500">{emp.gender}</Badge>
                  </td>
                  <td className="py-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] text-emerald-500 font-bold uppercase">Synced</span>
                    </div>
                  </td>
                  <td className="py-4 text-right pr-6">
                    <div className="flex justify-end gap-2">
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         className="h-9 w-9 text-zinc-500 hover:text-blue-400 hover:bg-blue-400/10 rounded-xl"
                         onClick={() => handleEditClick(emp)}
                       >
                         <Pencil size={16} />
                       </Button>
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         className="h-9 w-9 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl"
                         onClick={() => handleDeleteClick(emp)}
                       >
                         <Trash2 size={16} />
                       </Button>
                    </div>
                  </td>
                </tr>
              ))}
           </tbody>
        </table>
        {filtered.length === 0 && !loading && (
          <div className="py-32 text-center">
             <Users size={48} className="mx-auto text-zinc-800 mb-4 opacity-20" />
             <p className="text-zinc-600 font-mono text-sm uppercase tracking-widest">Karyawan tidak ditemukan</p>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-[#1a2233] border-zinc-800 text-white max-w-md shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 uppercase tracking-tighter font-black">
              <Pencil className="text-blue-500" size={20} /> Edit Data Karyawan
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 mt-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Nama Lengkap</label>
              <Input 
                value={editForm.name}
                onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                className="bg-zinc-950 border-zinc-800 focus:ring-blue-500 py-6 rounded-xl"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Jenis Kelamin</label>
              <select 
                value={editForm.gender}
                onChange={(e) => setEditForm({...editForm, gender: e.target.value})}
                className="w-full bg-zinc-950 border border-zinc-800 text-sm rounded-xl py-3 px-3 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-white"
              >
                <option value="unknown">Pilih...</option>
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
              </select>
            </div>
            <div className="pt-4 flex gap-3">
               <Button type="button" variant="ghost" className="flex-1 text-zinc-400" onClick={() => setEditOpen(false)}>Batal</Button>
               <Button 
                 type="submit" 
                 disabled={isUpdating}
                 className="flex-2 bg-blue-600 hover:bg-blue-500 text-white font-black px-8"
               >
                 {isUpdating ? "MENYIMPAN..." : "SIMPAN PERUBAHAN"}
               </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-[#1a2233] border-zinc-800 text-white max-w-sm shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 uppercase tracking-tighter font-black text-red-500">
              <AlertCircle size={20} /> Konfirmasi Hapus
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs mt-2">
              Apakah Anda yakin ingin menghapus <span className="text-white font-bold">{deletingEmp?.name}</span>? 
              Aksi ini akan menghapus data dari Database lokal dan memori Mesin Hikvision secara permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6 flex gap-2">
            <Button variant="ghost" className="text-zinc-400 hover:text-white" onClick={() => setDeleteOpen(false)}>Batal</Button>
            <Button 
              className="bg-red-600 hover:bg-red-500 text-white font-bold"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "MENGHAPUS..." : "YA, HAPUS DATA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
