import React, { useState, useEffect } from 'react';
import { 
  Send, 
  RotateCcw, 
  Monitor, 
  Smartphone, 
  History as HistoryIcon, 
  ChevronRight, 
  Sparkles,
  Layers,
  Code2,
  Eye,
  Settings,
  MoreVertical,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import './App.css';

function App() {
  const [prompt, setPrompt] = useState('');
  const [view, setView] = useState('preview');
  const [device, setDevice] = useState('desktop');
  const [isGenerating, setIsGenerating] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '';
  const [history, setHistory] = useState([]);
  const [currentSiteUrl, setCurrentSiteUrl] = useState('');
  const [projectCode, setProjectCode] = useState(null);
  const [activeFile, setActiveFile] = useState('');
  const [isLoadingCode, setIsLoadingCode] = useState(false);
  const [showNamingModal, setShowNamingModal] = useState(false);
  const [projectName, setProjectName] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (view === 'code' && currentSiteUrl) {
      const projectId = getProjectIdFromUrl(currentSiteUrl);
      if (projectId) fetchProjectCode(projectId);
    }
  }, [view, currentSiteUrl]);

  const getProjectIdFromUrl = (url) => {
    if (!url) return null;
    const parts = url.split('/');
    // Url format: http://localhost:5000/sites/site-123/index.html
    // ProjectId is site-123
    return parts[parts.length - 2];
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/history`);
      setHistory(response.data);
      if (response.data.length > 0 && !currentSiteUrl) {
        setCurrentSiteUrl(response.data[0].url);
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
    }
  };

  const fetchProjectCode = async (projectId) => {
    setIsLoadingCode(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/code/${projectId}`);
      if (response.data.success) {
        setProjectCode(response.data.files);
        // Set first file as active
        const files = Object.keys(response.data.files);
        if (files.length > 0) setActiveFile(files[0]);
      }
    } catch (error) {
      console.error("Failed to fetch code:", error);
    } finally {
      setIsLoadingCode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;
    
    // If we haven't asked for a name yet, show the modal
    if (!showNamingModal && !projectName) {
      setShowNamingModal(true);
      return;
    }

    setIsGenerating(true);
    setShowNamingModal(false);
    const userPrompt = prompt;
    const userProjectName = projectName;
    setPrompt('');
    setProjectName(''); // Reset for next project

    try {
      const response = await axios.post(`${API_BASE_URL}/api/generate`, {
        prompt: userPrompt,
        projectName: userProjectName
      });

      if (response.data.success) {
        const newSiteUrl = response.data.url;
        setCurrentSiteUrl(newSiteUrl);
        fetchHistory();
        setView('preview');
      }
    } catch (error) {
      console.error("Generation failed:", error);
      alert("Failed to generate site.");
    } finally {
      setIsGenerating(false);
    }
  };

  const loadHistoryItem = (item) => {
    setCurrentSiteUrl(item.url);
    if (view === 'code') {
      fetchProjectCode(item.id);
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">
            <Sparkles size={20} className="active-icon" />
          </div>
          <span className="logo-text">AI Builder</span>
        </div>

        <div className="sidebar-section">
          <p className="section-title">History</p>
          <div className="history-list">
            {history.map((item) => (
              <motion.div 
                key={item.id} 
                className={`history-item ${getProjectIdFromUrl(currentSiteUrl) === item.id ? 'active' : ''}`}
                whileHover={{ x: 4, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                onClick={() => loadHistoryItem(item)}
              >
                <HistoryIcon size={14} className="history-icon" />
                <div className="history-details">
                  <span className="history-title">{item.title}</span>
                  <span className="history-date">{item.date}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="sidebar-footer">
          <button className="footer-btn">
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Navbar */}
        <nav className="top-nav">
          <div className="nav-left">
            <div className="view-toggle glass">
              <button 
                className={`toggle-btn ${view === 'preview' ? 'active' : ''}`}
                onClick={() => setView('preview')}
              >
                <Eye size={16} />
                <span>Preview</span>
              </button>
              <button 
                className={`toggle-btn ${view === 'code' ? 'active' : ''}`}
                onClick={() => setView('code')}
              >
                <Code2 size={16} />
                <span>Code</span>
              </button>
            </div>
          </div>

          <div className="nav-center">
            <div className="device-toggle glass">
              <button 
                className={`device-btn ${device === 'desktop' ? 'active' : ''}`}
                onClick={() => setDevice('desktop')}
              >
                <Monitor size={16} />
              </button>
              <button 
                className={`device-btn ${device === 'mobile' ? 'active' : ''}`}
                onClick={() => setDevice('mobile')}
              >
                <Smartphone size={16} />
              </button>
            </div>
          </div>

          <div className="nav-right">
            {currentSiteUrl && (
              <div className="project-title-display glass">
                <Sparkles size={14} className="sparkle-icon" />
                <span>{history.find(h => h.id === getProjectIdFromUrl(currentSiteUrl))?.title || 'Current Project'}</span>
              </div>
            )}
            <button className="action-btn glass" onClick={() => setCurrentSiteUrl('')}>
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
            <button className="publish-btn">
              Publish
            </button>
          </div>
        </nav>

        {/* Workspace Area */}
        <div className="workspace-container">
          <AnimatePresence mode="wait">
            {isGenerating ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="loading-overlay"
              >
                <div className="loading-content">
                  <div className="spinner"></div>
                  <h3>Architecting your site...</h3>
                  <p>Generating components, styling, and logic using Gemini AI.</p>
                </div>
              </motion.div>
            ) : !currentSiteUrl ? (
              <div className="empty-state">
                <Sparkles size={48} className="empty-icon" />
                <h2>Ready to build something amazing?</h2>
                <p>Enter a prompt below to start your next big project.</p>
              </div>
            ) : view === 'preview' ? (
              <motion.div 
                key="iframe"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`frame-wrapper ${device}`}
              >
                <div className="frame-header">
                  <div className="dots">
                    <span></span><span></span><span></span>
                  </div>
                  <div className="address-bar">
                    <Layers size={12} />
                    <span>{currentSiteUrl}</span>
                  </div>
                </div>
                <iframe 
                  src={`${API_BASE_URL}${currentSiteUrl}`} 
                  title="Preview"
                  className="preview-iframe"
                />
              </motion.div>
            ) : (
              <motion.div 
                key="code-viewer"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="code-viewer glass"
              >
                {isLoadingCode ? (
                  <div className="loading-code">
                    <div className="spinner small"></div>
                    <span>Loading files...</span>
                  </div>
                ) : projectCode ? (
                  <>
                    <div className="code-sidebar">
                      <p className="code-sidebar-title">Files</p>
                      {Object.keys(projectCode).map(file => (
                        <div 
                          key={file} 
                          className={`file-item ${activeFile === file ? 'active' : ''}`}
                          onClick={() => setActiveFile(file)}
                        >
                          <FileText size={14} />
                          <span>{file}</span>
                        </div>
                      ))}
                    </div>
                    <div className="code-content">
                      <div className="code-header">
                        <span className="active-file-name">{activeFile}</span>
                      </div>
                      <pre className="code-block">
                        <code>{projectCode[activeFile]}</code>
                      </pre>
                    </div>
                  </>
                ) : (
                  <div className="no-code">Failed to load code</div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Project Naming Modal */}
        <AnimatePresence>
          {showNamingModal && (
            <motion.div 
              className="modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div 
                className="naming-modal glass"
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
              >
                <h3>Give your project a name</h3>
                <p>This will be used to identify your project in the history.</p>
                <input 
                  type="text" 
                  placeholder="e.g. My Awesome Portfolio"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSubmit(e);
                    }
                  }}
                />
                <div className="modal-actions">
                  <button className="cancel-btn" onClick={() => setShowNamingModal(false)}>Cancel</button>
                  <button 
                    className="confirm-btn" 
                    onClick={handleSubmit}
                    disabled={!projectName.trim()}
                  >
                    Start Generation
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Prompt Input Area */}
        <div className="prompt-area">
          <div className="prompt-container glass">
            <form onSubmit={handleSubmit} className="prompt-form">
              <textarea 
                placeholder="What do you want to build today?"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
              />
              <div className="prompt-controls">
                <div className="prompt-info">
                  <Sparkles size={14} className="sparkle-icon" />
                  <span>Powered by Gemini AI</span>
                </div>
                <button type="submit" className="send-btn" disabled={!prompt.trim() || isGenerating}>
                  {isGenerating ? <div className="btn-spinner"></div> : <Send size={18} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
