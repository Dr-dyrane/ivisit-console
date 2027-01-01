import { IdentityArtwork } from '../console/IdentityArtwork';
import { SpatialRecordGlyph } from '../console/SpatialRecordGlyph';
import {useRouteIviContext} from '../../features/copilot/ConsoleCopilotContext';
import { SectionHeading } from '../ui/SectionHeading';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Search, Clock, CalendarClock, TrendingUp, Loader2, X, Hospital, Ambulance, Calendar, ClipboardList, Stethoscope, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { FadingText } from '../ui/FadingText';
import { SearchRow } from '../mobile/canon/SearchRow';
import { MobileAmbulanceRow } from '../mobile/ambulances/MobileAmbulanceRow';
import { MobileStaffRow } from '../mobile/doctors/MobileDoctorsView';
import { MobileUserRow } from '../mobile/users/MobileUserRow';
import { MobileHospitalRow } from '../mobile/hospitals/MobileHospitalRow';
import { MobileRequestRow } from '../mobile/requests/MobileEmergencyList';
import { OverviewGroup, MobileListRow, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard, TapButton } from '../mobile/canon/Tap';
import { SkeletonGroupPanel } from '../mobile/canon/Loading';
import { getAccessibleNav } from '../../config/navigation';
import { useAuth } from '../../contexts/AuthContext';
import {
  CopilotActionButton,
  createQuickSearchAskRequest,
} from '../../features/copilot';
import {
  filterSearchResultsByNavigation,
  isSearchDestinationAccessible,
  searchService,
} from '../../services/searchService';

const resultLabel = category => category === 'Staff' ? 'Doctors' : category;

const categoryColors = {
  'Staff': 'hsl(var(--primary))',
  'Doctors': 'hsl(var(--primary))',
  'Hospitals': 'hsl(var(--info))',
  'Ambulances': 'hsl(var(--destructive))',
  'Visits': 'hsl(var(--success))',
  'Requests': 'hsl(var(--warning))',
  'Users': 'hsl(var(--secondary))',
};


const phoneIdentity = {
  Staff: [Stethoscope, 'primary'], Doctors: [Stethoscope, 'primary'], Hospitals: [Hospital, 'success'],
  Ambulances: [Ambulance, 'primary'], Visits: [Calendar, 'primary'],
  Requests: [ClipboardList, 'warning'], Users: [Users, 'muted'],
};
const searchSubjectArt={doctor:"doctor",hospital:"hospital",ambulance:"ambulance-unknown",emergency:"request"};
function PhoneSearchRow({title,subtitle,Icon,tone='muted',orbClass,avatar,rating,onClick,recordType}) {
  return <TapCard onClick={onClick} className="w-full min-h-[52px] px-2 py-2.5 flex items-center gap-3 rounded-inner text-left transition-colors enabled:hover:bg-foreground/[0.05]">
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center overflow-hidden ${avatar ? '' : 'identity-orb'} ${orbClass || ROW_IDENTITY_TONES[tone]}`}>
      {avatar?<img src={avatar} alt="" className="w-full h-full object-cover"/>:<IdentityArtwork name={searchSubjectArt[recordType]} size={34} fallback={<Icon size={18} aria-hidden="true"/>}/>}
    </span>
    <span className="min-w-0 flex-1">
      <FadingText className="text-sm font-medium text-foreground" title={title}>{title}</FadingText>
      {subtitle&&<FadingText className="text-xs text-muted-foreground" title={subtitle}>{subtitle}</FadingText>}
    </span>
    {rating&&<span className="text-xs text-muted-foreground shrink-0">Rating {rating}</span>}
  </TapCard>;
}
function PhoneSearchRequestRow({item,onClick}) {
  return <MobileRequestRow request={item.request} dataAttr="data-search-request-row" onOpen={onClick}/>;
}
function SearchVisitLocator({item,onClick}) {
  return <MobileListRow item={item} dataAttr="data-search-visit-row" onOpen={onClick}
    ariaLabel={['Open '+item.title,item.subtitle].filter(Boolean).join(', ')}
    iconNode={<SpatialRecordGlyph kind="visit" icon={item.sourceKind==='scheduled_visit'?CalendarClock:Stethoscope} size={38}/>} spatialIdentity iconSize={38}
    orbClass={ROW_IDENTITY_TONES.muted} title={item.title} meta={item.subtitle}
    compactTrailing fadeOverflow showStatusRail={false}/>;
}
function PhoneSearchContent({query,onSearch,loading,searchError,visibleResults,visibleSearchIssues,showResults,showPlaceholder,recentSearches,trendingSearches,suggestionsLoading,suggestionsError,onRetrySuggestions,onSelect,copilotRequest,onClose,page,onClearRecents,clearingRecents,clearRecentsMessage}) {
  const uniqueRecentSearches=recentSearches.filter((item,index,list)=>list.findIndex(v=>v.query.trim().toLowerCase()===item.query.trim().toLowerCase())===index);
  const retry=(onClick)=><TapButton onClick={onClick} className="mt-3 px-4 min-h-[44px] rounded-button surface-card text-sm font-medium">Try again</TapButton>;
  return <div data-phone-search-canon className="space-y-5">
    <SearchRow placeholder="Search iVisit" search={query} onSearchCommit={onSearch} searchAriaLabel="Search query" entityLabel="records"/>
    <div aria-busy={loading||suggestionsLoading&&showPlaceholder} className="space-y-5">
      {loading&&<><span className="sr-only" role="status">Searching</span><SkeletonGroupPanel rows={3} surface={page?"page":"grouped"}/></>}
      {showResults&&!loading&&searchError&&<div role="alert" className="rounded-inner surface-card p-4 text-center">
        <AlertCircle className="mx-auto mb-2 h-6 w-6 text-destructive"/><p className="text-sm font-medium">Search unavailable</p>{retry(()=>onSearch(query))}
      </div>}
      {showResults&&!loading&&!searchError&&visibleResults.length===0&&<div className="py-10 text-center text-muted-foreground">
        <Search className="mx-auto mb-3 h-7 w-7 opacity-50"/><p className="text-sm font-medium">No results for &quot;{query}&quot;</p>
      </div>}
      {showResults&&!loading&&!searchError&&visibleSearchIssues.length>0&&<div role="status" className="rounded-inner bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-100">Some result groups could not be loaded. The results shown are still available.</div>}
      {showResults&&!loading&&!searchError&&visibleResults.map(group=>{
        const [Icon,tone]=phoneIdentity[group.category]||[Search,'muted'];
        return <OverviewGroup surface={page?"page":"grouped"} key={query+group.category} label={resultLabel(group.category)} items={group.items} count={group.items.length} hairlineInset={['Hospitals','Requests','Ambulances'].includes(group.category)?62:56}
          render={item=>item.type==='doctor'&&item.doctor?<MobileStaffRow doctor={item.doctor} onOpen={()=>onSelect(item)}/>:item.type==='ambulance'&&item.ambulance?<MobileAmbulanceRow showStation ambulance={item.ambulance} onOpen={()=>onSelect(item)}/>:item.type==='hospital'&&item.hospital?<MobileHospitalRow hospital={item.hospital} onOpen={()=>onSelect(item)}/>:item.type==='emergency'&&item.request?<PhoneSearchRequestRow item={item} onClick={()=>onSelect(item)}/>:item.type==='user'&&item.user?<MobileUserRow dataAttr="data-search-user-row" user={item.user} onOpen={()=>onSelect(item)}/>:item.type==='visit'?<SearchVisitLocator item={item} onClick={()=>onSelect(item)}/>:<PhoneSearchRow title={item.title||'Untitled'} subtitle={item.subtitle} Icon={Icon} tone={tone} avatar={item.avatar} rating={item.rating} recordType={item.type} onClick={()=>onSelect(item)}/>}/>;
      })}
      {!page&&showResults&&!loading&&!searchError&&visibleResults.length>0&&<CopilotActionButton label="Ask Ivi about these results" compact request={copilotRequest} onBeforeOpen={onClose}/>}
      {showPlaceholder&&!loading&&<>
        {suggestionsLoading&&<SkeletonGroupPanel rows={3} surface={page?"page":"grouped"}/>}
        {!suggestionsLoading&&suggestionsError&&<div role="status" className="rounded-inner surface-card p-4 text-center"><p className="text-sm text-muted-foreground">Search suggestions are unavailable right now. You can still search.</p>{retry(onRetrySuggestions)}</div>}
        {!suggestionsLoading&&!suggestionsError&&recentSearches.length===0&&trendingSearches.length===0&&<div className="py-10 text-center text-muted-foreground"><Search className="mx-auto mb-3 h-7 w-7 opacity-50"/><p className="text-sm font-medium">Search the Console</p><p className="mt-1 text-xs">Enter at least two characters.</p></div>}
        {clearRecentsMessage&&<p role="status" className="text-xs text-muted-foreground px-1">{clearRecentsMessage}</p>}
        <OverviewGroup surface={page?"page":"grouped"} label="Recent searches" items={uniqueRecentSearches} action={<TapButton onClick={onClearRecents} disabled={clearingRecents||suggestionsLoading} className="min-h-[44px] px-2 rounded-inner text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-foreground/[0.05] disabled:opacity-50">{clearingRecents?'Clearing…':'Clear'}</TapButton>} render={item=><PhoneSearchRow title={item.query} Icon={Clock} onClick={()=>onSearch(item.query)}/>}/>
        <OverviewGroup surface={page?"page":"grouped"} label="Trending this week" items={trendingSearches} render={item=><PhoneSearchRow title={item.query} subtitle={`${item.count} searches`} Icon={TrendingUp} tone="primary" onClick={()=>onSearch(item.query)}/>}/>
      </>}
    </div>
  </div>;
}

export const QuickSearch = ({ isOpen, onClose, page = false }) => {
  const { profile, can } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchIssues, setSearchIssues] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [trendingSearches, setTrendingSearches] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState(null);
  const [clearingRecents, setClearingRecents] = useState(false);
  const [clearRecentsMessage, setClearRecentsMessage] = useState(null);
  const clearInFlight = useRef(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const requestSeqRef = useRef(0);
  const suggestionsSeqRef = useRef(0);
  const navigate = useNavigate();
  const accessibleNav = useMemo(
    () => profile ? getAccessibleNav(profile, can) : null,
    [can, profile]
  );
  const visibleResults = useMemo(
    () => filterSearchResultsByNavigation(results, accessibleNav),
    [accessibleNav, results]
  );
  const visibleSearchIssues = useMemo(
    () => searchIssues.filter((issue) => isSearchDestinationAccessible(issue?.path, accessibleNav)),
    [accessibleNav, searchIssues]
  );
  const visibleResultsCopilotRequest = useMemo(() => createQuickSearchAskRequest({
    query,
    resultGroups: visibleResults,
  }), [query, visibleResults]);
  useRouteIviContext(page&&!loading&&!searchError&&visibleResults.length>0?visibleResultsCopilotRequest:null);

  const loadRecentsAndTrending = useCallback(async () => {
    if (clearInFlight.current) return;
    const requestSeq = suggestionsSeqRef.current + 1;
    suggestionsSeqRef.current = requestSeq;
    setSuggestionsLoading(true);
    setSuggestionsError(null);
    const [recents, trending] = await Promise.allSettled([
      searchService.getRecentSearches(50),
      searchService.getTrendingSearches(8)
    ]);
    if (requestSeq !== suggestionsSeqRef.current) return;

    setRecentSearches(recents.status === 'fulfilled' ? recents.value : []);
    setTrendingSearches(trending.status === 'fulfilled' ? trending.value : []);
    if (recents.status === 'rejected' || trending.status === 'rejected') {
      setSuggestionsError('Search suggestions are unavailable right now. You can still search.');
    }
    setSuggestionsLoading(false);
  }, []);

  const showPlaceholder = query.trim().length < 2;
  useEffect(() => {
    if (isOpen && showPlaceholder) {
      loadRecentsAndTrending();
    }
  }, [isOpen, showPlaceholder, loadRecentsAndTrending]);

  const clearRecents = useCallback(async () => {
    if (clearInFlight.current) return;
    clearInFlight.current = true;
    suggestionsSeqRef.current += 1;
    setSuggestionsLoading(false);
    setClearingRecents(true);
    setClearRecentsMessage(null);
    try {
      await searchService.clearRecentSearches();
      setRecentSearches([]);
      setClearRecentsMessage('Recent searches cleared.');
    } catch {
      setClearRecentsMessage('Could not clear recent searches. Try again.');
    } finally {
      clearInFlight.current = false;
      setClearingRecents(false);
    }
  }, []);

  const handleSearch = useCallback(async (q) => {
    const requestSeq = requestSeqRef.current + 1;
    requestSeqRef.current = requestSeq;
    setQuery(q);
    setClearRecentsMessage(null);
    setSearchError(null);

    if (q.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { results: searchResults, errors: projectionErrors = [] } = await searchService.searchAll(q, 50, { profile });
      if (requestSeq !== requestSeqRef.current) return;

      setResults(searchResults);
      setSearchIssues(projectionErrors);
    } catch {
      if (requestSeq !== requestSeqRef.current) return;

      setResults([]);
      setSearchIssues([]);
      setSearchError('Search is temporarily unavailable. Try again.');
    } finally {
      if (requestSeq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [profile]);

  const handleSelect = useCallback((result) => {
    if (!isSearchDestinationAccessible(result?.path, accessibleNav)) return;

    requestSeqRef.current += 1;
    setLoading(false);
    setSearchError(null);
    setResults([]);
    setSearchIssues([]);
    searchService.recordSelection(query, result.type, result.id);
    navigate(result.path);
    onClose();
    setQuery('');
  }, [accessibleNav, query, navigate, onClose]);

  const handleRecentClick = useCallback((recentQuery) => {
    handleSearch(recentQuery);
  }, [handleSearch]);

  const handleTrendingClick = useCallback((trendingQuery) => {
    handleSearch(trendingQuery);
  }, [handleSearch]);

  const showResults = !showPlaceholder;

  useEffect(() => {
    if (!isOpen) {
      requestSeqRef.current += 1;
      suggestionsSeqRef.current += 1;
      setLoading(false);
      setSuggestionsLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const down = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [onClose]);

  const content = page ? <PhoneSearchContent query={query} onSearch={handleSearch} loading={loading} searchError={searchError}
    visibleResults={visibleResults} visibleSearchIssues={visibleSearchIssues} showResults={showResults} showPlaceholder={showPlaceholder}
    recentSearches={recentSearches} trendingSearches={trendingSearches} suggestionsLoading={suggestionsLoading} suggestionsError={suggestionsError}
    onClearRecents={clearRecents} clearingRecents={clearingRecents} clearRecentsMessage={clearRecentsMessage}
    onRetrySuggestions={loadRecentsAndTrending} onSelect={handleSelect} copilotRequest={visibleResultsCopilotRequest} onClose={onClose} page={page}/> : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={page ? "flex flex-col min-h-0 surface-card rounded-card" : "bg-background dark:bg-background/10 backdrop-blur-sm rounded-card flex flex-col max-h-[70vh]"}
        >
          {/* Header */}
          <div className="flex items-center px-6 py-4">
            <Search className="w-5 h-5 text-muted-foreground mr-3" />
            <input
              autoFocus={!page}
              data-search-editor="true"
              className="flex-1 min-w-0 h-12 bg-transparent text-xs md:text-lg placeholder:text-muted-foreground/50 font-normal focus-visible:shadow-[0_10px_32px_-24px_hsl(var(--primary)/0.8)]"
              placeholder={page ? "Search iVisit" : "Search doctors, hospitals, visits, requests..."}
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              aria-label="Search query"
              aria-invalid={Boolean(searchError)}
            />
            {loading && <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />}
            {query && (
              <button onClick={() => handleSearch('')} className="p-1 hover:bg-white/5 rounded-button" data-clear-control="quick" aria-label="Clear search">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            )}
            <div className="hidden sm:flex gap-2 ml-4">
              <kbd className="h-6 select-none items-center gap-1 rounded-icon bg-muted px-1.5 font-mono text-[10px] font-normal text-muted-foreground flex">
                <span className="text-xs">ESC</span>
              </kbd>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar" aria-busy={loading}>
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center"
                >
                  <Loader2 className="w-6 h-6 text-muted-foreground animate-spin mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Searching...</p>
                </motion.div>
              )}

              {showResults && !loading && searchError && (
                <motion.div
                  key="error"
                  role="alert"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-6 py-12 text-center"
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-icon bg-destructive/[0.08]">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">Search unavailable</p>
                  <p className="mt-1 text-xs text-muted-foreground">We could not load results right now.</p>
                  <button
                    type="button"
                    onClick={() => handleSearch(query)}
                    className="mt-3 rounded-button bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    Try again
                  </button>
                </motion.div>
              )}

              {showResults && !loading && !searchError && visibleResults.length === 0 && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center px-6"
                >
                  <Search className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No results for &quot;{query}&quot;</p>
                </motion.div>
              )}

              {showResults && !loading && !searchError && visibleSearchIssues.length > 0 && (
                <div
                  role="status"
                  className="mx-6 mb-2 rounded-inner bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100"
                >
                  Some result groups could not be loaded. The results shown are still available.
                </div>
              )}

              {showResults && !loading && !searchError && visibleResults.length > 0 && (
                <motion.div
                  key="results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-4 py-4 space-y-6"
                >
                  {!page&&<div className="px-2">
                    <CopilotActionButton
                      label="Ask Ivi about these results"
                      compact
                      request={visibleResultsCopilotRequest}
                      onBeforeOpen={onClose}
                    />
                    <p className="mt-2 px-1 text-xs leading-5 text-muted-foreground">
                      Uses only the results currently visible here.
                    </p>
                  </div>}
                  {visibleResults.map((category) => (
                    <div key={category.category}>
                      <div className="flex items-center gap-2 mb-3 px-2">
                        {categoryColors[category.category] && (
                          <div
                            className="w-2 h-2 rounded-pill"
                            style={{ backgroundColor: categoryColors[category.category] }}
                          />
                        )}
                        <SectionHeading>
                          {resultLabel(category.category)}
                        </SectionHeading>
                        <span className="text-xs font-medium text-muted-foreground/60">
                          {category.items.length}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {category.items.map((item) => item.type==='doctor'&&item.doctor?<MobileStaffRow key={item.id} doctor={item.doctor} onOpen={()=>handleSelect(item)}/>:item.type==='ambulance'&&item.ambulance?<MobileAmbulanceRow showStation key={item.id} ambulance={item.ambulance} onOpen={()=>handleSelect(item)}/>:item.type==='emergency' && item.request ? <PhoneSearchRequestRow key={item.id} item={item} onClick={()=>handleSelect(item)}/> : item.type==='hospital' && item.hospital ? <MobileHospitalRow key={item.id} hospital={item.hospital} onOpen={()=>handleSelect(item)}/> : item.type==='user'&&item.user?<MobileUserRow key={item.id} dataAttr="data-search-user-row" user={item.user} onOpen={()=>handleSelect(item)}/> : item.type==='visit' ? <SearchVisitLocator key={item.id} item={item} onClick={()=>handleSelect(item)}/> : (
                          <motion.button
                            key={item.id}

                            onClick={() => handleSelect(item)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-button hover:bg-white/5 transition-colors group text-left"
                          >
                            <div
                              className="w-9 h-9 rounded-icon flex items-center justify-center flex-shrink-0 transition-all"
                              style={{ backgroundColor: categoryColors[category.category] + '15' }}
                            >
                              {item.avatar ? (
                                <img src={item.avatar} alt={item.title || 'Item avatar'} className="w-full h-full rounded-icon object-cover" />
                              ) : (
                                <IdentityArtwork name={searchSubjectArt[item.type]} size={34} fallback={<div
                                  className="w-full h-full rounded-icon flex items-center justify-center text-white font-semibold text-xs"
                                  style={{ backgroundColor: categoryColors[category.category] }}
                                >
                                  {item.title?.charAt(0)?.toUpperCase() || '?'}
                                </div>}/>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <FadingText as="p" className="font-medium text-sm text-foreground" title={item.title}>
                                {item.title || 'Untitled'}
                              </FadingText>
                              {item.subtitle && <FadingText as="p" className="text-xs text-muted-foreground" title={item.subtitle}>
                                {item.subtitle}
                              </FadingText>}
                            </div>

                            {item.rating && (
                              <span className="text-xs font-semibold text-muted-foreground">
                                Rating {item.rating}
                              </span>
                            )}

                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {showPlaceholder && !loading && (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-4 py-4 space-y-6"
                >
                  {suggestionsLoading && (
                    <div className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground" role="status">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading search suggestions...
                    </div>
                  )}

                  {suggestionsError && !suggestionsLoading && (
                    <div className="rounded-inner bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100" role="status">
                      <p>{suggestionsError}</p>
                      <button
                        type="button"
                        onClick={loadRecentsAndTrending}
                        className="mt-2 rounded-button bg-amber-500/10 px-3 py-2 text-xs font-semibold transition-colors hover:bg-amber-500/15 focus-visible:bg-amber-500/15 active:scale-[0.98]"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {!suggestionsLoading && !suggestionsError && recentSearches.length === 0 && trendingSearches.length === 0 && (
                    <div className="px-2 py-8 text-center">
                      <Search className="mx-auto mb-2 h-7 w-7 text-muted-foreground/45" />
                      <p className="text-sm font-medium text-foreground">Search the Console</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">Type at least two characters to find an available record.</p>
                    </div>
                  )}
                  {clearRecentsMessage&&<p role="status" className="text-xs text-muted-foreground">{clearRecentsMessage}</p>}
                  <OverviewGroup label="Recent searches" items={recentSearches.filter((item,index,list)=>list.findIndex(v=>v.query.trim().toLowerCase()===item.query.trim().toLowerCase())===index)} action={<TapButton onClick={clearRecents} disabled={clearingRecents||suggestionsLoading} className="min-h-[44px] px-2 rounded-inner text-xs font-medium text-muted-foreground hover:text-foreground">{clearingRecents?'Clearing…':'Clear'}</TapButton>} render={item=><PhoneSearchRow title={item.query} Icon={Clock} onClick={()=>handleRecentClick(item.query)}/>}/>
                  {/* Trending Searches */}
                  {trendingSearches.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3 px-2">
                        <TrendingUp className="w-4 h-4 text-muted-foreground" />
                        <SectionHeading>
                          Trending this week
                        </SectionHeading>
                      </div>
                      <div className="space-y-1">
                        {trendingSearches.map((item, idx) => (
                          <motion.button
                            key={`trending-${idx}`}

                            onClick={() => handleTrendingClick(item.query)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-button hover:bg-white/5 transition-colors group text-left"
                          >
                            <span
                              className="w-6 h-6 rounded-icon flex items-center justify-center text-white font-semibold text-xs flex-shrink-0"
                              style={{ backgroundColor: item.color }}
                            >
                              {idx + 1}
                            </span>
                            <div className="flex-1">
                              <p className="font-normal text-sm text-foreground">{item.query}</p>
                              <p className="text-xs text-muted-foreground">{item.count} searches</p>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
  );
  if (page) return content;
  return <Dialog open={isOpen} onOpenChange={onClose}>
    <DialogContent className="p-2 overflow-hidden bg-transparent shadow-2xl max-w-3xl" style={{ borderWidth: 0 }}>
      <DialogTitle className="sr-only">Search</DialogTitle>
      <DialogDescription className="sr-only" data-shell-search-description="true">Search across console records and open the matching result.</DialogDescription>
      {content}
    </DialogContent>
  </Dialog>;
};

export default QuickSearch;
