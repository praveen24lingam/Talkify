import { useState, useEffect, useRef } from "react";
import axios from "../api/axios";

export default function SearchPanel({ onClose, onSelectConversation }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [searched, setSearched] = useState(false);
  
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setSearched(false);
      setError(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await axios.get(`/api/users/search?query=${query}`);
        setResults(res.data);
        setSearched(true);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  const handleStartConversation = async (userId) => {
    try {
      const res = await axios.post("/api/conversations", { participantId: userId });
      onSelectConversation(res.data);
      onClose();
    } catch (err) {
      alert("Failed to create conversation");
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface absolute inset-0 z-20">
      {/* Header */}
      <div className="h-16 bg-surface flex items-center gap-4 px-4 border-b border-border text-textPrimary">
        <button onClick={onClose} className="hover:bg-surfaceElevated p-2 rounded-full cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold tracking-tight">New Chat</h1>
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-border bg-background">
        <div className="bg-surface rounded-lg flex items-center px-3 py-2 border border-transparent focus-within:border-border shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-textMuted mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a user by name"
            className="flex-1 bg-transparent border-none outline-none text-sm text-textPrimary placeholder:text-textMuted"
          />
        </div>
      </div>

      {/* Results Area */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="p-6 flex justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-accent"></div>
          </div>
        )}

        {!loading && error && (
          <div className="p-6 text-center text-textSecondary text-sm">
            Something went wrong. Try again.
          </div>
        )}

        {!loading && !error && query.length < 2 && (
          <div className="p-6 text-center text-textSecondary text-sm">
            Search for a user by name
          </div>
        )}

        {!loading && !error && searched && results.length === 0 && (
          <div className="p-6 text-center text-textSecondary text-sm">
            No users found for '{query}'
          </div>
        )}

        {!loading && !error && searched && results.length > 0 && (
          <div>
            {results.map((u) => (
              <div
                key={u._id}
                onClick={() => handleStartConversation(u._id)}
                className="flex items-center gap-3 p-3 cursor-pointer hover:bg-surfaceElevated border-b border-border/50 transition-colors"
              >
                <div className="relative">
                  {u.avatar ? (
                    <img src={u.avatar} alt="Avatar" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center font-bold text-lg">
                      {u.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {u.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-success rounded-full border-2 border-surface"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-textPrimary truncate">{u.fullName}</h3>
                  <p className="text-sm text-textSecondary truncate">{u.email}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
