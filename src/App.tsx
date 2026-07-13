import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Network, MonitorSmartphone, Activity, Cable, Plus, Search, Trash2, Edit2, Download, Upload, Lock } from 'lucide-react';
import * as XLSX from 'xlsx';


const INITIAL_MOCK_DATA = {
  ipam: [
    { id: 1, ip: '172.17.0.1', name: 'Main-Router', type: 'Gateway', description:'Default gateway for internet', mac: '00:AA:BB:CC:DD:01', floor: '4th', dept: 'ICT', status: 'Active' },
    { id: 2, ip: '172.17.0.2', name: 'Core-SW-48', type: 'Switch', description:'4th floor switch', mac: '00:AA:BB:CC:DD:02', floor: '4th', dept: 'ICT', status: 'Active' }
  ],
  hardware: [
    { id: 1, assetId: 'ETH-BR-PC-01', brand: 'HP ProDesk 600', os: 'Win 10', user: 'Aster K.', dept: 'Finance', floor: '1st', status: 'Active' },
    { id: 2, assetId: 'ETH-BR-SW-01', brand: 'Cisco 2960', os: 'IOS', user: 'Network', dept: 'ICT', floor: '4th', status: 'Active' }
  ],
  logs: [
    { id: 1, ticket: 'LOG-002', date: '2026-07-01', dept: 'TV Studio', floor: '4th', issue: 'Slow file transfer', rootCause: '8-Port Hub bottleneck', status: 'Closed' }
  ],
  ports: [
    { id: 1, switch: 'Cisco-48P-Main', port: 'Port 1', connectedTo: 'Main-Router', type: 'Router', floor: '4th', drop: 'Server Room', status: 'Active' }
  ],
  passwords: []
};

export default function App() {
  const [activeTab, setActiveTab] = useState('ipam');
  const [floorFilter, setFloorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [formData, setFormData] = useState<any>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Hidden file input reference
  const fileInputRef = useRef<HTMLInputElement>(null);

const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Define your secret local admin password here
  const ADMIN_PASSWORD = "admin123";

  // --- NEW: LOGIN SUBMIT HANDLER ---
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setLoginError('');
      setPasswordInput(''); // Clear input field
    } else {
      setLoginError('Invalid administrative password token.');
    }
  };

// --- NEW CLOUD STATES ---
const [data, setData] = useState(INITIAL_MOCK_DATA);
const [isLoadingData, setIsLoadingData] = useState(true);

// --- PULL DATA FROM FIREBASE ON LOAD ---
useEffect(() => {
  const fetchDatabase = async () => {
    try {
      const docRef = doc(db, "infrastructure", "productionDatabase");
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const cloudData = docSnap.data();
        setData({ ...INITIAL_MOCK_DATA, ...cloudData });
      }
    } catch (error) {
      console.error("Firebase Sync Error:", error);
    } finally {
      setIsLoadingData(false);
    }
  };
  
  fetchDatabase();
}, []);

// --- PUSH DATA TO FIREBASE ON CHANGE ---
useEffect(() => {
  // Prevent overwriting the cloud with mock data before the initial download finishes
  if (isLoadingData) return; 
  
  const saveDatabase = async () => {
    try {
      await setDoc(doc(db, "infrastructure", "productionDatabase"), data);
    } catch (error) {
      console.error("Firebase Save Error:", error);
    }
  };

  saveDatabase();
}, [data, isLoadingData]);

  const tabs = [
    { id: 'ipam', label: 'IP Address Mgmt', icon: Network },
    { id: 'hardware', label: 'Hardware Assets', icon: MonitorSmartphone },
    { id: 'logs', label: 'Daily Logs', icon: Activity },
    { id: 'ports', label: 'Switch Ports', icon: Cable },
    { id: 'passwords', label: 'Credentials', icon: Lock }
  ];

  const columns: any = {
    ipam: ['IP Address', 'Device Name', 'Type', 'Description', 'MAC Address', 'Floor', 'Department', 'Status'],
    hardware: ['Asset ID', 'Brand & Model', 'OS', 'Assigned User', 'Department', 'Floor', 'Status'],
    logs: ['Ticket ID', 'Date', 'Dept', 'Floor', 'Issue Description', 'Root Cause', 'Status'],
    ports: ['Switch Name', 'Port #', 'Connected To', 'Device Type', 'Floor', 'Drop Location', 'Status'],
    passwords: ['IP Address', 'Device Name', 'Floor', 'Username', 'Password', 'Status']
  };

  const tabKeys: any = {
    ipam: ['ip', 'name', 'type', 'description', 'mac', 'floor', 'dept', 'status'],
    hardware: ['assetId', 'brand', 'os', 'user', 'dept', 'floor', 'status'],
    logs: ['ticket', 'date', 'dept', 'floor', 'issue', 'rootCause', 'status'],
    ports: ['switch', 'port', 'connectedTo', 'type', 'floor', 'drop', 'status'],
    passwords: ['ipadd', 'dname', 'floor', 'uname', 'pass', 'status']
  };

  const getBadgeStyle = (status: string) => {
    if (!status) return 'bg-gray-100 text-gray-700 border-gray-200';
    switch (status.toLowerCase()) {
      case 'active': case 'closed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'isolated': return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'dynamic': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'maintenance': case 'open': case 'warning': return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const filteredData = useMemo(() => {
    return (data as any)[activeTab].filter((item: any) => {
      const matchFloor = floorFilter === 'All' || item.floor === floorFilter;
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      return matchFloor && matchStatus;
    });
  }, [data, activeTab, floorFilter, statusFilter]);

  const handleInputChange = (e: any) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDelete = (idToDelete: number) => {
    if (window.confirm('Delete this record configuration permanently?')) {
      setData({
        ...data,
        [activeTab]: (data as any)[activeTab].filter((item: any) => item.id !== idToDelete)
      });
    }
  };

  const handleEdit = (row: any) => {
    setFormData({ ...row });
    setEditingId(row.id);
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    let updatedTabData;

    if (editingId !== null) {
      updatedTabData = (data as any)[activeTab].map((item: any) => 
        item.id === editingId ? { ...formData, id: editingId } : item
      );
    } else {
      const newId = (data as any)[activeTab].length > 0 ? Math.max(...(data as any)[activeTab].map((d: any) => d.id)) + 1 : 1;
      const basePayload = { ...formData };
      if (!basePayload.status) basePayload.status = 'Active';
      if (!basePayload.floor) basePayload.floor = '1st';
      
      updatedTabData = [...(data as any)[activeTab], { id: newId, ...basePayload }];
    }

    setData({ ...data, [activeTab]: updatedTabData });
    setFormData({});
    setEditingId(null);
  };

  // MULTI-SHEET EXCEL EXPORT GENERATOR
  const exportAllToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    const sheetLabels: any = {
      ipam: 'IP Address Management',
      hardware: 'Hardware Inventory',
      logs: 'Daily Infrastructure Logs',
      ports: 'Switch Infrastructure Ports',
      passwords:'Credentials of Devices'
    };

    Object.keys(data).forEach((key) => {
      const dataset = (data as any)[key];
      
      const structuredRows = dataset.map((item: any) => {
        const structuralRecord: any = {};
        tabKeys[key].forEach((dataKey: string, index: number) => {
          const headerName = columns[key][index];
          structuralRecord[headerName] = item[dataKey] || '';
        });
        return structuralRecord;
      });

      const worksheet = XLSX.utils.json_to_sheet(structuredRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetLabels[key]);
    });

    XLSX.writeFile(workbook, 'AMECO_AA_Office_IT_Infrastructure_Data.xlsx');
  };

  // --- NEW: REVERSE STRUCTURAL EXCEL IMPORT ENGINE ---
  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const binaryString = evt.target?.result;
        const workbook = XLSX.read(binaryString, { type: 'binary' });

        const sheetToTabMap: any = {
          'IP Address Management': 'ipam',
          'Hardware Inventory': 'hardware',
          'Daily Infrastructure Logs': 'logs',
          'Switch Infrastructure Ports': 'ports',
          'Credentials of Devices': 'passwords'
        };

        const importedDatabase: any = { ...data };
        let validFileParsed = false;

        workbook.SheetNames.forEach((sheetName) => {
          const internalTabKey = sheetToTabMap[sheetName];
          if (!internalTabKey) return; // Ignore irrelevant sheets if present

          validFileParsed = true;
          const worksheet = workbook.Sheets[sheetName];
          const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet);

          // Build objects back into proper database mappings matching internal states
          const processedRows = rawRows.map((row: any, index: number) => {
            const mappedRecord: any = { id: index + 1 };
            
            columns[internalTabKey].forEach((headerLabel: string, colIdx: number) => {
              const internalFieldKey = tabKeys[internalTabKey][colIdx];
              if (row[headerLabel] !== undefined) {
                mappedRecord[internalFieldKey] = String(row[headerLabel]);
              } else {
                mappedRecord[internalFieldKey] = '';
              }
            });
            return mappedRecord;
          });

          importedDatabase[internalTabKey] = processedRows;
        });

        if (!validFileParsed) {
          alert("Import failed: The selected Excel workbook does not contain valid IT Tracker sheets.");
          return;
        }

        if (window.confirm("WARNING: Importing this file will completely overwrite your current tracking database. Do you want to proceed?")) {
          setData(importedDatabase);
          alert("Database successfully restored from Excel spreadsheet archive!");
        }

      } catch (err) {
        console.error(err);
        alert("An error occurred parsing the spreadsheet. Ensure it is a valid format generated by this app.");
      }
    };

    reader.readAsBinaryString(file);
    // Reset selection token to allow loading the same workbook twice if needed
    e.target.value = '';
  };
  if (isLoadingData) 
    return 
      <div className="p-10 text-center">Connecting to Cloud Database...</div>;

// --- NEW: CONDITIONAL RENDER FOR UNAUTHENTICATED USERS ---
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans antialiased">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="text-center mb-6">
            <div className="inline-flex p-3 bg-blue-50 text-blue-600 rounded-2xl mb-3">
              <Network size={32} />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">System Access Restricted</h2>
            <p className="text-sm text-slate-500 mt-1">Enter your administrative credential to manage network topography</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Admin Password</label>
              <input 
                required 
                type="password" 
                value={passwordInput} 
                onChange={(e) => setPasswordInput(e.target.value)} 
                placeholder="••••••••" 
                className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium text-center text-lg tracking-widest"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xl font-semibold text-center">
                {loginError}
              </p>
            )}

            <button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-md shadow-blue-500/10 transition-all duration-200 text-sm"
            >
              Unlock Terminal
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Your original main dashboard return statement continues completely untouched below...
  return (
    
    <div className="min-h-screen bg-slate-100 p-6 font-sans text-slate-800 antialiased">
      {/* Structural Header Banner */}
      <div className="max-w-7xl mx-auto mb-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">AMECO Addis Ababa IT Tracker</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Network Configuration Layer (172.17.0.0/24) — G+4 Operations Facility</p>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* HIDDEN IMPORT INPUT COMPONENT */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImportExcel} 
            accept=".xlsx, .xls" 
            className="hidden" 
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-800 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-all duration-200 group text-sm"
          >
            <Upload size={18} className="group-hover:-translate-y-0.5 transition-transform" />
            Import Excel Backup
          </button>

          <button 
            onClick={exportAllToExcel}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-all duration-200 group text-sm"
          >
            <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
            Export All Tabs to Excel
          </button>
          {/* --- NEW: LOGOUT TERMINAL BUTTON --- */}

          <button 
            onClick={() => setIsAuthenticated(false)}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-all duration-200 text-sm"
          >
            Lock Terminal
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigation Deck */}
        <div className="lg:col-span-1 space-y-2.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setFormData({}); setEditingId(null); }}
                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 border text-left ${
                  isActive 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10' 
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Engine */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Main Data Container Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row gap-4 justify-between items-center">
              <div className="flex items-center gap-2.5 text-sm font-bold text-slate-700">
                <Search size={16} className="text-slate-400" />
                <span>{tabs.find(t => t.id === activeTab)?.label} Storage Matrix</span>
              </div>
              <div className="flex gap-2.5 text-xs">
                <select value={floorFilter} onChange={(e) => setFloorFilter(e.target.value)} className="bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-700 shadow-sm outline-none focus:border-blue-500 cursor-pointer">
                  <option value="All">All Floor Maps</option><option value="Ground">Ground Floor</option><option value="1st">1st Floor</option><option value="4th">4th Floor</option>
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-700 shadow-sm outline-none focus:border-blue-500 cursor-pointer">
                  <option value="All">All Conditions</option><option value="Active">Active</option><option value="Isolated">Isolated</option><option value="Closed">Closed</option><option value="Open">Open</option><option value="Warning">Warning</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[850px]">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    {columns[activeTab].map((col: string, idx: number) => (
                      <th key={idx} className="px-6 py-4">{col}</th>
                    ))}
                    <th className="px-6 py-4 text-right">Row Administration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredData.length > 0 ? filteredData.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition-colors text-slate-700 font-medium">
                      {tabKeys[activeTab].map((key: string, idx: number) => (
                        <td key={idx} className="px-6 py-3.5 whitespace-nowrap">
                          {key === 'status' ? (
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${getBadgeStyle(row[key])}`}>{row[key]}</span>
                          ) : (
                            <span className={key === 'ticket' || key === 'assetId' || key === 'ip' ? 'font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded' : ''}>
                              {row[key]}
                            </span>
                          )}
                        </td>
                      ))}
                      <td className="px-6 py-3.5 whitespace-nowrap text-right flex justify-end gap-1.5">
                        <button onClick={() => handleEdit(row)} className="p-1.5 text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-200 rounded-lg transition-all" title="Edit Configuration">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(row.id)} className="p-1.5 text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg transition-all" title="Flush Configuration">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={columns[activeTab].length + 1} className="px-6 py-12 text-center text-slate-400 font-medium">No system configurations match the criteria.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Form Processing System Workspace */}
          <div className={`rounded-2xl shadow-sm border p-6 transition-all duration-300 ${editingId ? 'bg-amber-50/40 border-amber-200' : 'bg-white border-slate-200/80'}`}>
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus size={18} className={editingId ? "text-amber-500" : "text-blue-500"} /> 
              {editingId ? `Modify Core Schema Record ID: #${editingId}` : `Insert New ${tabs.find(t => t.id === activeTab)?.label} Entry`}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
              {columns[activeTab].map((col: string, idx: number) => {
                const stateKey = tabKeys[activeTab][idx];

                if (stateKey === 'dept') { // Replace 'type' with whatever key you want to target
                  return (
                    <div key={idx} className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{col}</label>
                      <select required name={stateKey} value={formData[stateKey] || ''} onChange={handleInputChange} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700">
                        <option value="" disabled>Select {col}...</option>
                        <option value="FInance">FInance</option>
                        <option value="Editors">Editors</option>
                        <option value="TV Studio">TV Studio</option>
                        <option value="Radio Studio">Radio Studio</option>
                        <option value="Amharic">Amharic</option>
                        <option value="English">English</option>
                        <option value="Local Language">Local Language</option>
                        <option value="Content">Content(ይዘት)</option>
                      </select>
                    </div>
                  )
                }
                if (stateKey === 'floor') {
                  return (
                    <div key={idx} className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{col}</label>
                      <select required name={stateKey} value={formData[stateKey] || ''} onChange={handleInputChange} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700">
                        <option value="" disabled>Select Floor...</option><option value="Ground">Ground Floor</option><option value="1st">1st Floor</option><option value="4th">4th Floor</option>
                      </select>
                    </div>
                  )
                }
                if (stateKey === 'type') { // Replace 'type' with whatever key you want to target
                  return (
                    <div key={idx} className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{col}</label>
                      <select required name={stateKey} value={formData[stateKey] || ''} onChange={handleInputChange} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700">
                        <option value="" disabled>Select {col}...</option>
                        <option value="Hub">Access Point(WIFI)</option>
                        <option value="Hub">Hub</option>
                        <option value="Laptop">Laptop</option>
                        <option value="Printer">Printer</option>
                        <option value="Router">Router</option>
                        <option value="Server">Server</option>
                        <option value="Switch">Switch</option>
                        <option value="Workstation">Workstation</option>
                      </select>
                    </div>
                  )
                }
                if (stateKey === 'status') {
                  return (
                    <div key={idx} className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{col}</label>
                      <select required name={stateKey} value={formData[stateKey] || ''} onChange={handleInputChange} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700">
                        <option value="" disabled>Select Status...</option><option value="Active">Active</option><option value="Isolated">Isolated</option><option value="Closed">Closed</option><option value="Open">Open</option><option value="Warning">Warning</option>
                      </select>
                    </div>
                  )
                }
                return (
                  <div key={idx} className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{col}</label>
                    <input required type={stateKey === 'date' ? 'date' : 'text'} name={stateKey} value={formData[stateKey] || ''} onChange={handleInputChange} placeholder={`Enter ${col.toLowerCase()}`} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-medium placeholder:text-slate-400" />
                  </div>
                );
              })}
              <div className="md:col-span-4 mt-2 flex justify-end gap-3">
                {editingId && (
                  <button type="button" onClick={() => { setFormData({}); setEditingId(null); }} className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all">
                    Dismiss Edit
                  </button>
                )}
                <button type="submit" className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm text-white ${editingId ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
                  {editingId ? 'Modify Workspace Context' : 'Commit Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}