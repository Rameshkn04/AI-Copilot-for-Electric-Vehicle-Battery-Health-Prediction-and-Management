import React, { useState, useMemo } from 'react';
import { useTelemetry } from '../contexts/TelemetryContext';
import { 
  BookOpen, 
  Plus, 
  Search, 
  FileText, 
  Tag, 
  Calendar,
  MessageSquare,
  Upload,
  Trash2,
  Filter
} from 'lucide-react';

const KnowledgeBase = () => {
  const { knowledgeBase, loading, api } = useTelemetry();
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  const [uploadForm, setUploadForm] = useState({
    title: '',
    content: '',
    category: 'general',
    tags: ''
  });

  const categories = [
    'general',
    'battery_chemistry',
    'charging_protocols',
    'maintenance',
    'troubleshooting',
    'safety',
    'performance',
    'warranty'
  ];

  const mockKnowledge = [
    {
      id: 1,
      title: 'Lithium-Ion Battery Basics',
      content: 'Lithium-ion batteries are rechargeable batteries that use lithium ions as the primary component of their electrochemistry. They are commonly used in electric vehicles due to their high energy density and long cycle life.',
      category: 'battery_chemistry',
      tags: ['lithium-ion', 'battery', 'chemistry', 'basics'],
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: 2,
      title: 'Optimal Charging Practices',
      content: 'To maximize battery life, charge your EV battery between 20% and 80% state of charge. Avoid frequent deep discharges and extreme temperatures during charging.',
      category: 'charging_protocols',
      tags: ['charging', 'best-practices', 'battery-life', 'optimization'],
      created_at: new Date(Date.now() - 172800000).toISOString()
    },
    {
      id: 3,
      title: 'Battery Maintenance Schedule',
      content: 'Regular battery maintenance includes checking connections, monitoring temperature, and ensuring proper ventilation. Schedule inspections every 6 months.',
      category: 'maintenance',
      tags: ['maintenance', 'schedule', 'inspections', 'connections'],
      created_at: new Date(Date.now() - 259200000).toISOString()
    }
  ];

  const allKnowledge = useMemo(() => [...knowledgeBase, ...mockKnowledge], [knowledgeBase]);

  const filteredKnowledge = useMemo(() => {
    return allKnowledge.filter(doc => {
      const matchesSearch = [doc.title, doc.content].some(v => v?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
      const matchesTag = !tagFilter || (doc.tags || []).some(t => t.toLowerCase().includes(tagFilter.toLowerCase()));
      return matchesSearch && matchesCategory && matchesTag;
    });
  }, [allKnowledge, searchQuery, selectedCategory, tagFilter]);

  const handleUpload = async (e) => {
    e.preventDefault();
    try {
      await api.ingestDocument(uploadForm.title, uploadForm.content);
      setUploadForm({ title: '', content: '', category: 'general', tags: '' });
      setShowUploadForm(false);
    } catch (error) {
      console.error('Failed to upload document:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Knowledge Base</h1>
        <p className="text-gray-600">RAG-powered knowledge repository for battery management</p>
      </div>

      {/* Action Bar */}
      <div className="mb-8 space-y-3">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search knowledge base..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="Filter by tag"
              className="px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <button
            onClick={() => setShowUploadForm(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Document</span>
          </button>
        </div>
      </div>

      {/* Upload Form Modal */}
      {showUploadForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Add Knowledge Document</h3>
              <button
                onClick={() => setShowUploadForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <Plus className="h-6 w-6 transform rotate-45" />
              </button>
            </div>
            
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({...uploadForm, title: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({...uploadForm, category: e.target.value})}
                  className="input-field"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={uploadForm.tags}
                  onChange={(e) => setUploadForm({...uploadForm, tags: e.target.value})}
                  className="input-field"
                  placeholder="battery, charging, maintenance"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Content
                </label>
                <textarea
                  value={uploadForm.content}
                  onChange={(e) => setUploadForm({...uploadForm, content: e.target.value})}
                  className="input-field"
                  rows={6}
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary disabled:opacity-50"
                >
                  {loading ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Knowledge Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredKnowledge.map((doc) => (
          <div key={doc.id} className="card hover:shadow-xl transition-all duration-300">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg bg-primary-100">
                <FileText className="h-5 w-5 text-primary-600" />
              </div>
              <div className="flex space-x-2">
                <button className="p-1 text-gray-400 hover:text-gray-600">
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button className="p-1 text-gray-400 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
              {doc.title}
            </h3>
            
            <p className="text-gray-600 text-sm mb-4 line-clamp-3">
              {doc.content}
            </p>
            
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Tag className="h-4 w-4 text-gray-400" />
                <span className="text-xs text-gray-500">
                  {(doc.category || 'general').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </span>
              </div>
              
              {doc.tags && doc.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {doc.tags.slice(0, 3).map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                  {doc.tags.length > 3 && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                      +{doc.tags.length - 3}
                    </span>
                  )}
                </div>
              )}
              
              <div className="flex items-center space-x-2 text-xs text-gray-400">
                <Calendar className="h-3 w-3" />
                <span>{new Date(doc.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredKnowledge.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No documents found</h3>
          <p className="text-gray-500 mb-4">
            {searchQuery ? 'Try adjusting your search terms' : 'Start building your knowledge base'}
          </p>
          {!searchQuery && (
            <button
              onClick={() => setShowUploadForm(true)}
              className="btn-primary"
            >
              Add First Document
            </button>
          )}
        </div>
      )}

      {/* Statistics */}
      <div className="mt-12">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Knowledge Base Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600 mb-1">
                {filteredKnowledge.length}
              </div>
              <p className="text-sm text-gray-600">Matching Documents</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 mb-1">
                {categories.length}
              </div>
              <p className="text-sm text-gray-600">Categories</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 mb-1">
                {filteredKnowledge.reduce((sum, doc) => sum + (doc.tags?.length || 0), 0)}
              </div>
              <p className="text-sm text-gray-600">Total Tags</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 mb-1">
                {new Set(filteredKnowledge.map(doc => doc.category)).size}
              </div>
              <p className="text-sm text-gray-600">Active Categories</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBase;




