"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ListPlus, Plus, Heart, Share2, Layers, X, Search, Check, Trash2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/auth";
import { animeApi, AnimeCard } from "@/lib/api";

export interface CustomList {
  id: string;
  name: string;
  description: string;
  titles: string[];
  likes: number;
  liked?: boolean;
  author: string;
  createdAt: string;
}

const INITIAL_LISTS: CustomList[] = [
  {
    id: "1",
    name: "Top 10 Dark Fantasy Masterpieces",
    description: "Curated collection of high-stakes atmospheric anime with god-tier soundtracks.",
    titles: ["Shingeki no Kyojin", "Jujutsu Kaisen", "Kimetsu no Yaiba", "Berserk", "Tokyo Ghoul"],
    likes: 342,
    author: "LeviCaptain",
    createdAt: "2026-08-20",
  },
  {
    id: "2",
    name: "Must-Watch Cyberpunk & Sci-Fi",
    description: "Dystopian futuristic anime featuring high tech, low life, and killer visuals.",
    titles: ["Steins;Gate", "Cyberpunk: Edgerunners", "Ghost in the Shell", "Akira", "Psycho-Pass"],
    likes: 215,
    author: "CyberRonin",
    createdAt: "2026-08-22",
  },
  {
    id: "3",
    name: "Best Winter 2026 Seasonals",
    description: "Ongoing top recommendations from community reviews.",
    titles: ["Solo Leveling Season 2", "Chainsaw Man: Reze Arc", "Bleach: TYBW Part 3"],
    likes: 128,
    author: "AnimeLexicon Mod",
    createdAt: "2026-08-25",
  },
];

export default function ListsPage() {
  const { user } = useAuth();
  const [lists, setLists] = useState<CustomList[]>(INITIAL_LISTS);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("animelexicon_custom_lists");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setLists(parsed);
      }
    } catch {}
  }, []);

  const persistLists = (next: CustomList[]) => {
    try {
      localStorage.setItem("animelexicon_custom_lists", JSON.stringify(next));
    } catch {}
  };

  // New List Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AnimeCard[]>([]);
  const [selectedTitles, setSelectedTitles] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Search anime for adding to custom list
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const data = await animeApi.search({ q: query.trim(), page_size: 6 });
      setSearchResults(data.results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const addTitleToList = (titleName: string) => {
    if (selectedTitles.includes(titleName)) {
      toast.error("Title already added to list");
      return;
    }
    setSelectedTitles([...selectedTitles, titleName]);
    toast.success(`Added "${titleName}" to list`);
  };

  const removeTitleFromList = (titleName: string) => {
    setSelectedTitles(selectedTitles.filter((t) => t !== titleName));
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("List title is required");
      return;
    }
    if (selectedTitles.length === 0) {
      toast.error("Add at least one anime title to your custom list");
      return;
    }

    const newListObj: CustomList = {
      id: String(Date.now()),
      name: newTitle.trim(),
      description: newDesc.trim() || "User curated anime collection",
      titles: selectedTitles,
      likes: 1,
      liked: true,
      author: user?.username || "AnimeOtaku",
      createdAt: new Date().toISOString().split("T")[0],
    };

    setLists((prev) => {
      const next = [newListObj, ...prev];
      persistLists(next);
      return next;
    });
    toast.success("Custom list created successfully!");
    setIsModalOpen(false);

    // Reset Form
    setNewTitle("");
    setNewDesc("");
    setSearchQuery("");
    setSearchResults([]);
    setSelectedTitles([]);
  };

  const toggleLikeList = (id: string) => {
    setLists((prev) => {
      const next = prev.map((l) => {
        if (l.id === id) {
          const isLiked = l.liked;
          return {
            ...l,
            liked: !isLiked,
            likes: isLiked ? l.likes - 1 : l.likes + 1,
          };
        }
        return l;
      });
      persistLists(next);
      return next;
    });
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ListPlus className="w-6 h-6 text-[var(--primary)] animate-pulse" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Custom Anime Lists & Curations
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Create, share, and discover custom user-curated anime collections
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
        >
          <Plus className="w-4 h-4" /> Create Custom List
        </button>
      </div>

      {/* Grid of Custom Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lists.map((list) => (
          <motion.div
            key={list.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-3xl border border-[var(--border)] p-5 hover:border-[var(--primary)]/40 transition-all shadow-md space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--primary)]">
                <span className="flex items-center gap-1 font-bold">
                  <Layers className="w-3.5 h-3.5" /> {list.titles.length} Titles
                </span>
                <span className="text-[var(--text-muted)]">by {list.author}</span>
              </div>

              <h3 className="font-bold text-sm text-[var(--text-primary)]">{list.name}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{list.description}</p>

              {/* Tag Badges for Titles */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {list.titles.map((title) => (
                  <span
                    key={title}
                    className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]"
                  >
                    {title}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)] mt-2">
              <button
                onClick={() => toggleLikeList(list.id)}
                className={`flex items-center gap-1.5 transition-colors font-bold ${
                  list.liked ? "text-pink-500" : "hover:text-pink-400"
                }`}
              >
                <Heart className={`w-4 h-4 ${list.liked ? "fill-current text-pink-500" : ""}`} />
                <span>{list.likes} Likes</span>
              </button>

              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success(`Share link for "${list.name}" copied to clipboard!`);
                }}
                className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Create Custom List Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-3xl border border-[var(--border)] p-6 max-w-xl w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--primary)]" />
                  <h2 className="font-display font-extrabold text-lg text-[var(--text-primary)]">
                    Create Custom Anime List
                  </h2>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-xl glass hover:bg-white/10 text-[var(--text-muted)] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateList} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">List Name *</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Top 10 Psychological Thrillers..."
                    className="w-full px-4 py-2.5 rounded-xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Describe what makes this custom curation special..."
                    className="w-full px-4 py-2.5 rounded-xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
                  />
                </div>

                {/* Add Titles Search */}
                <div className="space-y-2">
                  <label className="block font-bold text-[var(--text-secondary)]">Search & Add Anime Titles</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      placeholder="Type anime title (e.g., Attack on Titan, Naruto, Steins;Gate)..."
                      className="w-full px-4 py-2.5 pl-9 rounded-xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
                    />
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-3" />
                  </div>

                  {/* Search Results Dropdown */}
                  {searchResults.length > 0 && (
                    <div className="glass rounded-2xl border border-[var(--border)] p-2 space-y-1 max-h-40 overflow-y-auto">
                      {searchResults.map((res) => (
                        <div
                          key={res.anime_id}
                          onClick={() => addTitleToList(res.name)}
                          className="p-2 rounded-xl hover:bg-[var(--primary-glow)] cursor-pointer flex items-center justify-between text-xs text-[var(--text-primary)] transition-colors"
                        >
                          <span className="font-bold truncate">{res.name}</span>
                          <span className="text-[10px] text-[var(--primary)] font-mono">+ Add</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Selected Titles List */}
                  {selectedTitles.length > 0 && (
                    <div className="pt-2 space-y-1">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                        Selected ({selectedTitles.length}):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedTitles.map((t) => (
                          <span
                            key={t}
                            className="px-3 py-1 rounded-xl bg-[var(--primary-glow)] border border-[var(--primary)]/40 text-[var(--primary)] font-bold flex items-center gap-1.5"
                          >
                            {t}
                            <Trash2
                              onClick={() => removeTitleFromList(t)}
                              className="w-3 h-3 cursor-pointer hover:text-red-400"
                            />
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl glass text-[var(--text-secondary)] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white font-bold shadow-md hover:shadow-lg transition-all"
                  >
                    Save & Publish List
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

