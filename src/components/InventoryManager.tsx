import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { InventoryItem, InventoryCategory, ClinicalReport } from '../types';
import { 
  Search, Plus, Package, ShieldAlert, Tag, 
  Trash2, RefreshCw, Layers, Check, Filter, X, Edit3, Calendar, FileText
} from 'lucide-react';

interface InventoryManagerProps {
  inventory: InventoryItem[];
  reports?: ClinicalReport[];
  onAddItem: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdateStock: (id: string, newCount: number) => void;
  onDeleteItem?: (id: string) => void;
  onUpdateItem?: (item: InventoryItem) => void;
}

export default function InventoryManager({
  inventory,
  reports = [],
  onAddItem,
  onUpdateStock,
  onDeleteItem,
  onUpdateItem
}: InventoryManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<InventoryCategory | 'all' | 'low-stock'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [restockQtyInput, setRestockQtyInput] = useState<{ [id: string]: string }>({});

  // Sales Ledger modal state
  const [selectedItemForLedger, setSelectedItemForLedger] = useState<InventoryItem | null>(null);
  const [showLedgerModal, setShowLedgerModal] = useState(false);

  // Add Item form state
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'glasses' as InventoryCategory,
    sku: '',
    stockCount: '',
    minStockCount: '',
    unitPrice: '',
    sellingPrice: '',
    description: '',
    gst: ''
  });

  // Edit Item form state
  const [editItemData, setEditItemData] = useState({
    id: '',
    name: '',
    category: 'glasses' as InventoryCategory,
    sku: '',
    stockCount: '',
    minStockCount: '',
    unitPrice: '',
    sellingPrice: '',
    description: '',
    lastRestocked: '',
    gst: ''
  });

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItemData.name || !editItemData.stockCount || !editItemData.minStockCount || !editItemData.sellingPrice) return;

    if (onUpdateItem) {
      onUpdateItem({
        id: editItemData.id,
        name: editItemData.name,
        category: editItemData.category,
        sku: editItemData.sku.trim() || `SKU-${editItemData.category.toUpperCase().slice(0,3)}-${Math.floor(100 + Math.random()*950)}`,
        stockCount: parseInt(editItemData.stockCount) || 0,
        minStockCount: parseInt(editItemData.minStockCount) || 0,
        unitPrice: parseFloat(editItemData.unitPrice) || 0,
        sellingPrice: parseFloat(editItemData.sellingPrice) || 0,
        description: editItemData.description,
        lastRestocked: editItemData.lastRestocked || new Date().toISOString().split('T')[0],
        gst: parseFloat(editItemData.gst) || 0
      });
    }
    setIsEditing(false);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.stockCount || !newItem.minStockCount || !newItem.sellingPrice) return;

    // Generate simple SKU if empty
    const finalSku = newItem.sku.trim() || `SKU-${newItem.category.toUpperCase().slice(0,3)}-${Math.floor(100 + Math.random()*900)}`;

    onAddItem({
      name: newItem.name,
      category: newItem.category,
      sku: finalSku,
      stockCount: parseInt(newItem.stockCount) || 0,
      minStockCount: parseInt(newItem.minStockCount) || 5,
      unitPrice: parseFloat(newItem.unitPrice) || 0,
      sellingPrice: parseFloat(newItem.sellingPrice) || 0,
      description: newItem.description,
      lastRestocked: new Date().toISOString().split('T')[0],
      gst: parseFloat(newItem.gst) || 0
    });

    // Reset
    setNewItem({
      name: '',
      category: 'glasses',
      sku: '',
      stockCount: '',
      minStockCount: '',
      unitPrice: '',
      sellingPrice: '',
      description: '',
      gst: ''
    });
    setShowAddForm(false);
  };

  const handleRestockSubmit = (id: string, currentCount: number) => {
    const amount = parseInt(restockQtyInput[id]) || 0;
    if (amount <= 0) return;

    onUpdateStock(id, currentCount + amount);
    setRestockQtyInput(prev => ({ ...prev, [id]: '' }));
  };

  // Filter items
  const filteredInventory = inventory.filter(item => {
    // Search
    const q = searchQuery.toLowerCase();
    const matchesSearch = item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);

    // Tab category
    if (selectedCategory === 'all') return matchesSearch;
    if (selectedCategory === 'low-stock') {
      return matchesSearch && item.stockCount <= item.minStockCount;
    }
    return matchesSearch && item.category === selectedCategory;
  });

  // Filter reports to get logs where:
  // 1. report is confirmed
  // 2. medicineName matches selectedItemForLedger.name
  const ledgerLogs = selectedItemForLedger 
    ? (reports || []).filter(r => 
        r &&
        r.isConfirmed && 
        r.medicinePrescription && 
        r.medicinePrescription.some(med => med && med.name && med.name.toLowerCase() === selectedItemForLedger?.name?.toLowerCase())
      ).map(r => {
        const matchingMed = r.medicinePrescription.find(med => med && med.name && med.name.toLowerCase() === selectedItemForLedger?.name?.toLowerCase());
        return {
          id: r.id,
          date: r.date,
          patientName: r.patientName,
          patientId: r.patientId,
          quantity: matchingMed?.quantity || 1
        };
      }).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const totalPrescribed = ledgerLogs.reduce((acc, curr) => acc + curr.quantity, 0);

  return (
    <div className="space-y-6 text-left font-sans">
      
      {/* Top Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 shrink-0">
            <Package className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-950 tracking-tight">Clinic Inventory Ledger</h2>
            <p className="text-xs text-slate-700 font-medium">Track and manage therapeutic items, lenses, spectacles, drops, and medicines.</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold shadow-md shadow-blue-100 flex items-center gap-1.5 self-start sm:self-center"
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAddForm ? 'Close Product Form' : 'Add New Inventory Item'}
        </button>
      </div>

      {/* Add New Item Slide-out Form */}
      {showAddForm && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6">
          <h3 className="font-bold text-slate-950 text-sm border-b border-slate-50 pb-2">Create New Stock Product</h3>
          
          <form onSubmit={handleAddSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Item/Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Antibiotic drops, Blue-cut glasses..."
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Category *</label>
                <select
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value as InventoryCategory })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="glasses">Spectacles & Lenses</option>
                  <option value="medicines">Medicines (Capsules/Tablets)</option>
                  <option value="drops">Ophthalmic Drops</option>
                  <option value="other">Other Supplies</option>
                </select>
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">SKU Code (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. DRP-TIM-05"
                  value={newItem.sku}
                  onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Starting Stock *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 50"
                  value={newItem.stockCount}
                  onChange={(e) => setNewItem({ ...newItem, stockCount: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Safety Minimum *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 10"
                  value={newItem.minStockCount}
                  onChange={(e) => setNewItem({ ...newItem, minStockCount: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Unit Purchase Cost (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={newItem.unitPrice}
                  onChange={(e) => setNewItem({ ...newItem, unitPrice: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Selling Price (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 300"
                  value={newItem.sellingPrice}
                  onChange={(e) => setNewItem({ ...newItem, sellingPrice: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">GST (%)</label>
                <input
                  type="number"
                  placeholder="e.g. 18"
                  value={newItem.gst}
                  onChange={(e) => setNewItem({ ...newItem, gst: e.target.value })}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
            </div>
            
            {(parseFloat(newItem.gst) > 0) && (
              <div className="text-[11px] text-emerald-700 font-bold px-1">
                Total Price (with GST): ₹{((parseFloat(newItem.sellingPrice) || 0) * (1 + (parseFloat(newItem.gst) || 0) / 100)).toFixed(2)}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Product Description / Instructions</label>
              <textarea
                placeholder="e.g. Anti-glaucoma topical drop solution, keep refrigerated, shelf-life 24 months..."
                rows={2}
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md shadow-blue-100"
            >
              Add Product to Active Inventory
            </button>
          </form>
        </div>
      )}

      {/* Category Tabs & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category filters */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'glasses', label: 'Spectacles' },
            { id: 'medicines', label: 'Medicines' },
            { id: 'drops', label: 'Eye Drops' },
            { id: 'other', label: 'Other' },
            { id: 'low-stock', label: 'Low Stock Alert' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedCategory(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                selectedCategory === tab.id 
                  ? 'bg-slate-900 text-white' 
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.id === 'low-stock' && <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search products, SKUs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Inventory Items Listing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredInventory.length === 0 ? (
          <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-600 space-y-2">
            <Package className="w-12 h-12 text-slate-200 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No inventory products found</p>
            <p className="text-xs">Adjust your filters or add a new stock card above.</p>
          </div>
        ) : (
          filteredInventory.map((item) => {
            const isLow = item.stockCount <= item.minStockCount;
            const currentRestockQty = restockQtyInput[item.id] || '';
            
            return (
              <div 
                key={item.id} 
                onClick={() => {
                  setSelectedItemForLedger(item);
                  setShowLedgerModal(true);
                }}
                className={`bg-white border rounded-2xl p-5 shadow-sm transition-all hover:shadow-md hover:border-blue-500 hover:ring-2 hover:ring-blue-50/50 flex flex-col justify-between space-y-4 text-left relative overflow-hidden cursor-pointer ${
                  isLow ? 'border-rose-100 ring-1 ring-rose-50' : 'border-slate-200'
                }`}
              >
                {/* Warning indicator */}
                {isLow && (
                  <div className="absolute top-0 right-0 bg-rose-500 text-white text-[11px] font-extrabold px-2 py-0.5 uppercase tracking-widest rounded-bl-lg">
                    Low Stock Alert
                  </div>
                )}

                <div className="space-y-1.5">
                <div className="flex justify-between items-start gap-4">
                  <span className={`inline-flex items-center gap-1 text-[11px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                    item.category === 'glasses' ? 'bg-blue-50 text-blue-700' :
                    item.category === 'drops' ? 'bg-teal-50 text-teal-700' :
                    item.category === 'medicines' ? 'bg-purple-50 text-purple-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {item.category}
                  </span>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditItemData({
                          id: item.id,
                          name: item.name,
                          category: item.category,
                          sku: item.sku,
                          stockCount: item.stockCount.toString(),
                          minStockCount: item.minStockCount.toString(),
                          unitPrice: item.unitPrice.toString(),
                          sellingPrice: item.sellingPrice.toString(),
                          description: item.description,
                          lastRestocked: item.lastRestocked,
                          gst: (item.gst || 0).toString()
                        });
                        setIsEditing(true);
                      }}
                      title="Edit Item"
                      className="p-1 border border-slate-200 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onDeleteItem) onDeleteItem(item.id);
                      }}
                      title="Delete Item"
                      className="p-1 border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                  <h3 className="font-extrabold text-slate-950 text-sm leading-snug">{item.name}</h3>
                  <p className="text-[11px] font-mono font-bold text-slate-600">SKU: {item.sku}</p>
                  
                  {item.description && (
                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium line-clamp-2 pt-1">{item.description}</p>
                  )}
                </div>

                {/* Pricing block */}
                <div className="grid grid-cols-2 gap-2 py-2 border-t border-b border-slate-50 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Purchase Cost</span>
                    <span className="font-semibold text-slate-600">₹{item.unitPrice || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Selling Price</span>
                    <span className="font-bold text-emerald-800">₹{item.sellingPrice}</span>
                  </div>
                </div>

                {/* Stock bar and indicators */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500">Stock Count:</span>
                    <span className={`font-black ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                      {item.stockCount} <span className="text-[11px] text-slate-600 font-medium">/ min {item.minStockCount}</span>
                    </span>
                  </div>

                  {/* Stock progress line */}
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className={`h-1.5 rounded-full transition-all duration-300 ${isLow ? 'bg-rose-500' : 'bg-blue-600'}`} 
                      style={{ width: `${Math.min(100, (item.stockCount / (item.minStockCount * 3)) * 100)}%` }}
                    ></div>
                  </div>

                  <p className="text-[11px] text-slate-600">Last restock logged: {item.lastRestocked}</p>
                </div>

                {/* Quick Add Stock Control */}
                <div className="pt-3 border-t border-slate-50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="Qty"
                      min={1}
                      max={999}
                      value={currentRestockQty}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRestockQtyInput(prev => ({ ...prev, [item.id]: e.target.value }))}
                      className="w-12 text-center text-xs border border-slate-200 rounded py-1 px-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <span className="text-[11px] text-slate-600">units</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestockSubmit(item.id, item.stockCount);
                    }}
                    className="px-3 py-1 bg-slate-900 text-white rounded text-[11px] font-bold hover:bg-slate-800 transition-all flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Top-up
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* EDIT ITEM MODAL OVERLAY */}
      {isEditing && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative space-y-6 animate-scale-up">
            <button 
              type="button" 
              onClick={() => setIsEditing(false)}
              className="absolute top-4 right-4 p-2 text-slate-600 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-950 tracking-tight">Edit Inventory Item</h3>
              <p className="text-xs text-slate-500">Modify stock details, pricing parameters, and clinical details.</p>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Product Title *</label>
                  <input 
                    type="text" 
                    required 
                    value={editItemData.name} 
                    onChange={e => setEditItemData({...editItemData, name: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Category *</label>
                  <select 
                    value={editItemData.category} 
                    onChange={e => setEditItemData({...editItemData, category: e.target.value as any})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="medicine">Medicine / Drops</option>
                    <option value="equipment">Clinical Equipment</option>
                    <option value="glass">Optical Glass / Frames</option>
                    <option value="consumable">Consumable Supplies</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Current Live Stock *</label>
                  <input 
                    type="number" 
                    required 
                    value={editItemData.stockCount} 
                    onChange={e => setEditItemData({...editItemData, stockCount: parseInt(e.target.value) || 0})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Minimum Stock Threshold *</label>
                  <input 
                    type="number" 
                    required 
                    value={editItemData.minStockCount} 
                    onChange={e => setEditItemData({...editItemData, minStockCount: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Unit Cost (₹) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={editItemData.unitPrice} 
                    onChange={e => setEditItemData({...editItemData, unitPrice: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Billing Price (₹) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={editItemData.sellingPrice} 
                    onChange={e => setEditItemData({...editItemData, sellingPrice: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">GST (%)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 18"
                    value={editItemData.gst} 
                    onChange={e => setEditItemData({...editItemData, gst: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>
              
              {(parseFloat(editItemData.gst) > 0) && (
                <div className="text-[11px] text-emerald-700 font-bold px-1">
                  Total Price (with GST): ₹{((parseFloat(editItemData.sellingPrice) || 0) * (1 + (parseFloat(editItemData.gst) || 0) / 100)).toFixed(2)}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Storage / Shelf Location</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Cabinet A-3" 
                    value={editItemData.location} 
                    onChange={e => setEditItemData({...editItemData, location: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Batch / Lot Number</label>
                  <input 
                    type="text" 
                    placeholder="e.g. B-9011X" 
                    value={editItemData.batchNumber} 
                    onChange={e => setEditItemData({...editItemData, batchNumber: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditing(false)} 
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 flex items-center justify-center cursor-pointer"
                >
                  Save Product Updates
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* TRANSACTION HISTORY & LEDGER MODAL */}
      {showLedgerModal && selectedItemForLedger && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative space-y-6 animate-scale-up">
            <button 
              type="button" 
              onClick={() => {
                setShowLedgerModal(false);
                setSelectedItemForLedger(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-600 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 flex-shrink-0">
                <Package className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-950 tracking-tight">{selectedItemForLedger?.name}</h3>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border uppercase">
                    {selectedItemForLedger?.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  SKU: <span className="font-mono font-bold text-slate-700">{selectedItemForLedger?.sku}</span> • 
                  Last Restocked: <span className="font-bold text-slate-700">{selectedItemForLedger?.lastRestocked}</span>
                </p>
              </div>
            </div>

            {/* Basic details and Prices block */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 text-xs">
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Current Stock</span>
                <span className={`text-lg font-extrabold block mt-0.5 ${
                  (selectedItemForLedger?.stockCount ?? 0) <= (selectedItemForLedger?.minStockCount ?? 0) ? 'text-rose-600' : 'text-slate-800'
                }`}>
                  {selectedItemForLedger?.stockCount} units
                </span>
                <span className="text-[11px] text-slate-500 font-medium block mt-0.5">Threshold: {selectedItemForLedger?.minStockCount}</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Purchase Cost</span>
                <span className="text-lg font-extrabold text-slate-700 block mt-0.5">₹{selectedItemForLedger?.unitPrice || 'N/A'}</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">Per unit</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Selling Price</span>
                <span className="text-lg font-extrabold text-emerald-800 block mt-0.5">₹{selectedItemForLedger?.sellingPrice}</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">Patient billing</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Total Prescribed</span>
                <span className="text-lg font-extrabold text-blue-900 block mt-0.5">{totalPrescribed} units</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">From clinical logs</span>
              </div>
            </div>

            {/* Logs List */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Historical Prescription & Sales Logs</h4>
              
              <div className="border border-slate-150 rounded-2xl overflow-hidden text-xs max-h-[300px] overflow-y-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 font-bold text-slate-600">
                      <th className="p-3">Prescription Date</th>
                      <th className="p-3">Patient ID</th>
                      <th className="p-3">Patient Name</th>
                      <th className="p-3 text-right">Units Prescribed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerLogs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-600 space-y-1">
                          <FileText className="w-8 h-8 text-slate-200 mx-auto" />
                          <p className="font-bold text-slate-700">No confirmed ledger logs found</p>
                          <p className="text-[11px]">Stock reductions are logged once clinical reports are finalized and confirmed.</p>
                        </td>
                      </tr>
                    ) : (
                      ledgerLogs.map((log, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3 font-semibold text-slate-700 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-600" />
                            {log.date}
                          </td>
                          <td className="p-3 font-mono text-slate-500">{log.patientId}</td>
                          <td className="p-3 font-bold text-slate-900">{log.patientName}</td>
                          <td className="p-3 text-right font-black text-blue-900">{log.quantity} units</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button 
                type="button" 
                onClick={() => {
                  setShowLedgerModal(false);
                  setSelectedItemForLedger(null);
                }}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-950 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                Close Ledger
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
