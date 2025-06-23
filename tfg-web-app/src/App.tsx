import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import CircularProgress from '@mui/material/CircularProgress';
import SendIcon from '@mui/icons-material/Send';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';

import getOllamaResponse from './utils/ollama-calls';

type Message = {
  role: 'user' | 'assistant' | 'system';
  content: string;
};

type ChatSession = {
  id: string;
  name: string;
  messages: Message[];
};

const LOCAL_STORAGE_KEY = 'willow_chat_sessions';

function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed: ChatSession[] = JSON.parse(saved);
      setSessions(parsed);
      if (parsed.length > 0) {
        const lastActiveId = localStorage.getItem('last_active_session_id');
        const initialActiveSession = parsed.find(s => s.id === lastActiveId) || parsed[0];
        setActiveSessionId(initialActiveSession.id);
        setMessages(initialActiveSession.messages);
      } else {
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  useEffect(() => {
    if (!activeSessionId) return;
    const updatedSessions = sessions.map(s =>
      s.id === activeSessionId ? { ...s, messages } : s
    );
    setSessions(updatedSessions);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedSessions));
    localStorage.setItem('last_active_session_id', activeSessionId);
  }, [messages, activeSessionId, sessions]);

  useEffect(() => {
    const timer = setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100); 
    return () => clearTimeout(timer);
  }, [messages, isLoading]);

  const createNewSession = () => {
    const id = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id,
      name: `New chat ${sessions.length + 1}`,
      messages: [],
    };
    const newSessions = [newSession, ...sessions];
    setSessions(newSessions);
    setActiveSessionId(id);
    setMessages([]);
    setDrawerOpen(false);
  };

  const loadSession = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (!session) return;
    setActiveSessionId(id);
    setMessages(session.messages);
    setDrawerOpen(false);
  };

  const deleteSession = (id: string) => {
    if (sessions.length === 1) {
      alert("You cannot delete the last chat session.");
      return;
    }

    const updatedSessions = sessions.filter(s => s.id !== id);
    setSessions(updatedSessions);

    if (activeSessionId === id) {
      setActiveSessionId(updatedSessions[0].id);
      setMessages(updatedSessions[0].messages);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedSessions));
  };

  const resetConversation = () => {
    setMessages([]);
  };

  const handleRenameSession = (id: string, newName: string) => {
    const updatedSessions = sessions.map(s =>
      s.id === id ? { ...s, name: newName.trim() || `Chat ${sessions.findIndex(sess => sess.id === id) + 1}` } : s
    );
    setSessions(updatedSessions);
    setEditingSessionId(null);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedSessions));
  };

  const handleSubmit = async () => {
    if (!userInput.trim() || isLoading) return;

    setIsLoading(true);
    const newUserMessage: Message = { role: 'user', content: userInput.trim() };
    const updatedMessages = [...messages, newUserMessage];

    setMessages(updatedMessages);
    setUserInput('');

    try {
      const prompt = updatedMessages
        .map(
          m => `<|start_header_id|>${m.role}<|end_header_id|>\n${m.content.trim()}\n<|eot_id|>`
        )
        .join('\n') + '\n<|start_header_id|>assistant<|end_header_id|>\n';

      const response = await getOllamaResponse(prompt);

      setMessages(currentMessages => [...currentMessages, { role: 'assistant', content: response.trim() }]);
    } catch (error) {
      setMessages(currentMessages => [...currentMessages, { role: 'assistant', content: 'Error fetching response' }]);
      console.error('Error fetching Ollama response:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* AppBar */}
      <AppBar position="fixed" className="app-bar">
        <Toolbar sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '64px', px: 2 }}>
          <IconButton
            edge="start"
            color="inherit"
            aria-label="open drawer"
            onClick={() => setDrawerOpen(true)}
            sx={{ position: 'absolute', left: 16 }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              edge="start"
              color="inherit"
              aria-label="logo"
              onClick={() => window.location.reload()}
              sx={{ p: 0 }}
            >
              <img src="./logo.svg" alt="Logo" width={40} height={40} />
            </IconButton>

            <Typography
              variant="h6"
              component="div"
              className="app-bar-title"
            >
              Willow's corner
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Drawer for sessions */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ className: 'drawer-paper' }}
      >
        <Box sx={{ width: 260, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box className="drawer-header">
            <Typography variant="h6">Chats</Typography>
            <IconButton onClick={() => setDrawerOpen(false)} color="inherit">
              <CloseIcon />
            </IconButton>
          </Box>

          <Button
            fullWidth
            variant="contained"
            className="drawer-new-chat-button"
            onClick={createNewSession}
            sx={{ mb: 1, mx: 2, mt: 2, width: 'calc(100% - 32px)' }}
          >
            + New Chat
          </Button>

          <Divider sx={{ bgcolor: '#444', mx: 2 }} />

          <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
            <List>
              {sessions.map(session => (
                <ListItemButton
                  key={session.id}
                  selected={session.id === activeSessionId}
                  onClick={() => {
                    if (editingSessionId !== session.id) {
                      loadSession(session.id);
                    }
                  }}
                  className="drawer-list-item"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    pr: 1
                  }}
                >
                  {/* Logic for displaying TextField or Chat Name */}
                  {editingSessionId === session.id ? (
                    <TextField
                      value={session.name}
                      onChange={(e) => {
                        setSessions(current => current.map(s => s.id === session.id ? { ...s, name: e.target.value } : s));
                      }}
                      onBlur={() => handleRenameSession(session.id, session.name)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleRenameSession(session.id, session.name);
                        }
                        if (e.key === 'Escape') {
                          setEditingSessionId(null);
                          const originalName = sessions.find(s => s.id === session.id)?.name || '';
                          setSessions(current => current.map(s => s.id === session.id ? { ...s, name: originalName } : s));
                        }
                      }}
                      variant="standard"
                      autoFocus
                      fullWidth
                      className="session-name-edit-field"
                      InputProps={{ 
                        className: 'chat-name-edit-input', // Added class to InputProps
                      }}
                    />
                  ) : (
                    <ListItemText
                      primary={session.name}
                      secondary={`${session.messages.length} messages`}
                      primaryTypographyProps={{ className: 'drawer-list-item-text-primary' }}
                      secondaryTypographyProps={{ className: 'drawer-list-item-text-secondary' }}
                      onClick={() => loadSession(session.id)}
                      sx={{ flexGrow: 1 }}
                    />
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {/* Edit/Save Button */}
                    {editingSessionId !== session.id ? (
                      <IconButton
                        edge="end"
                        aria-label="edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSessionId(session.id);
                        }}
                        sx={{ color: '#aaa' }}
                      >
                        <EditIcon />
                      </IconButton>
                    ) : (
                      <IconButton
                        edge="end"
                        aria-label="save"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSessionId(null);
                        }}
                        sx={{ color: '#fa7a10' }}
                      >
                        <CheckIcon />
                      </IconButton>
                    )}

                    {/* Delete Button */}
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSession(session.id);
                      }}
                      sx={{ color: 'rgba(255, 0, 0, 0.7)' }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </ListItemButton>
              ))}
            </List>
          </Box>
        </Box>
      </Drawer>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          mt: '64px',
          width: '100%',
          maxWidth: 1200,
          minWidth: 320,
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          padding: 2,
          bgcolor: '#1e1e1e',
          borderRadius: 2,
          color: 'white',
          boxSizing: 'border-box',
          // Key adjustment for scrolling: Defines a calculated height for the main container
          // Subtracts AppBar height (64px) and approximate input/button height (about 100px)
          height: 'calc(100vh - 64px - 100px)',
          minHeight: 'calc(100vh - 64px - 100px)',
        }}
      >
        {/* Chat window */}
        <Box
          sx={{
            flexGrow: 1,
            overflowY: 'auto',
            mb: 1,
            p: 2,
            bgcolor: '#2a2a2a',
            borderRadius: 2,
            boxShadow: 'inset 0 0 8px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {messages.length === 0 ? (
            <Box className="empty-chat-placeholder"
              sx={{
                flexGrow: 1,
                height: '100%',
                minHeight: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
              }}
            >
              <Typography variant="h5" sx={{ fontFamily: 'Bacalisties', mb: 2, color: '#fa7a10' }}>
                Welcome to Willow's Corner
              </Typography>
              <Typography variant="body1" sx={{ color: '#aaaaaa', maxWidth: '600px', mx: 'auto', mb: 3 }}>
                Your AI companion for crafting immersive TTRPG narratives. Generate ideas,
                build worlds, and unleash your creativity for your next adventure.
              </Typography>
              <Typography variant="body2" sx={{ color: '#888888' }}>
                Start by asking Willow anything, like:
              </Typography>
              <List sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
                <ListItemText primary="• Describe a bustling dwarven city." primaryTypographyProps={{ sx: { color: '#ffffff' } }} />
                <ListItemText primary="• Create a mysterious NPC with a hidden agenda." primaryTypographyProps={{ sx: { color: '#ffffff' } }} />
                <ListItemText primary="• Suggest a plot hook for a grim fantasy campaign." primaryTypographyProps={{ sx: { color: '#ffffff' } }} />
              </List>
            </Box>
          ) : (
            <Box sx={{ width: '100%' }}>
              {messages.map((msg, i) => (
                <Box
                  key={i}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    gap: 1.5,
                    mb: 1.5,
                  }}
                >
                  {msg.role === 'assistant' && (
                    <Box sx={{ flexShrink: 0, mt: 0.5 }}>
                      <img src="./logo.svg" alt="Willow" width={30} height={30} style={{ borderRadius: '50%' }} />
                    </Box>
                  )}
                  <Box
                    sx={{
                      bgcolor: msg.role === 'user' ? '#fa7a10cc' : '#444',
                      color: 'white',
                      p: 1.2,
                      whiteSpace: 'pre-wrap',
                      flexGrow: 1,
                      borderRadius: msg.role === 'user'
                        ? '15px 15px 0 15px'
                        : '15px 15px 15px 0',
                    }}
                  >
                    {msg.content}
                  </Box>
                  {msg.role === 'user' && (
                    <Box sx={{ flexShrink: 0, mt: 0.5 }}>
                      <Box sx={{ width: 30, height: 30, borderRadius: '50%', bgcolor: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '0.8rem' }}>
                        P
                      </Box>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          )}
          {isLoading && (
            <Box sx={{ alignSelf: 'flex-start', p: 1.2, borderRadius: 2 }}>
              <CircularProgress size={20} sx={{ color: '#fa7a10' }} />
            </Box>
          )}
          <div ref={chatEndRef} />
        </Box>

        {/* Input and buttons */}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <TextField
            variant="outlined"
            placeholder="Type your message..."
            value={userInput}
            onChange={e => setUserInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            multiline
            maxRows={4}
            sx={{ flexGrow: 1 }}
            autoFocus
            disabled={isLoading}
          />
          <Button
            variant="contained"
            onClick={handleSubmit}
            sx={{ whiteSpace: 'nowrap' }}
            disabled={isLoading}
          >
            {isLoading ? <CircularProgress size={24} color="inherit" /> : <SendIcon />}
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={resetConversation}
            disabled={isLoading}
          >
            <RestartAltIcon sx={{ mr: 1 }} />
            Reset
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default App;