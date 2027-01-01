import { SpatialRecordGlyph } from '../console/SpatialRecordGlyph';
"use client";

import React, { useState } from 'react';
import { Calendar, FileText, Globe, Newspaper, Link2 } from 'lucide-react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowGroup, WorkflowRow } from './hospital/HospitalWorkflowLayout';
import { CopilotActionButton, createHealthNewsGuidanceRequest } from '../../features/copilot';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { getNewsCompactIdentity } from '../pages/health-news/healthNewsPageModel';

const formatLabel = (value, fallback) => {
  const text = String(value || '').trim();
  return text ? text.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) : fallback;
};
const formatNewsDate = value => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString([], { month:'short',day:'numeric',year:'numeric' });
};
const sourceUrl = news => {
  if (news?.source_url_valid === false) return null;
  try {const url=new URL(news?.url);return ['https:','http:'].includes(url.protocol)?url.href:null;}
  catch{return null;}
};

export const HealthNewsRecordWorkflow = ({news, onClose, relatedEntries=[]}) => {
  const [step,setStep]=useState(null);
  const url=sourceUrl(news), imageUrl=String(news?.image_url||'').trim();
  const category=formatLabel(news?.category,'General'), source=String(news?.source_host||news?.source||'').trim()||'Unknown source';
  const identity=getNewsCompactIdentity(news?.category);
  const CategoryIcon=identity.icon||Newspaper, status=news?.published===true?'Published':news?.published===false?'Draft':'Unknown status';
  const publishedOn=formatNewsDate(news?.created_at);
  const title=step==='reading'?'Source note':step==='details'?'View details':'News details';
  const hasNote=Boolean(String(news?.description||'').trim()||String(news?.content||'').trim());
  return <div className="space-y-3 pb-5" data-news-read data-news-stage={step||'summary'}>
    <WorkflowSheetHeader title={title} onBack={step?()=>setStep(step==='reading'?'details':null):undefined}/>
    {!step&&<>
      <section className="surface-card rounded-card p-4" data-news-overview>
        <div className="flex items-center gap-3">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.tone]||ROW_IDENTITY_TONES.muted}`}><SpatialRecordGlyph kind="news" icon={CategoryIcon} size={38}/></span>
          <div className="min-w-0"><h3 className="text-lg font-semibold [overflow-wrap:anywhere]">{String(news?.title||'').trim()||'Untitled health news'}</h3><p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{status} · {source}</p></div>
        </div>
      </section>
      <WorkflowGroup family="metric" iconRows>
        <WorkflowRow icon={Calendar} label="Published" trailingValue={publishedOn||'Unknown'}/>
      </WorkflowGroup>
      <WorkflowGroup family="action" iconRows>
        <WorkflowRow icon={FileText} label="View details" onClick={()=>setStep('details')}/>
        {url&&<WorkflowRow icon={Globe} label="Visit source" href={url}/>}
      </WorkflowGroup>
      {news?.id&&<CopilotActionButton label="Review with Copilot" compact request={createHealthNewsGuidanceRequest({article:news,relatedEntries})} onBeforeOpen={onClose}/>}
    </>}
    {step==='details'&&<>
      {imageUrl&&<img key={news?.id} src={imageUrl} alt="" loading="lazy" className="h-44 w-full rounded-inner object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }}/>}
      <WorkflowGroup family="metric" iconRows>
        <WorkflowRow icon={CategoryIcon} tone={identity.tone} label="Category" trailingValue={category}/>
        <WorkflowRow icon={Globe} label="Source" trailingValue={source}/>
        <WorkflowRow icon={Calendar} label="Published" trailingValue={publishedOn||'Unknown'}/>
        <WorkflowRow icon={Link2} label="Link" detail={url||'No valid link'} copyValue={url} copyLabel="Copy source URL"/>
        {news?.id&&<WorkflowRow label="Article ID" detail={String(news.id).slice(0,8)} copyValue={news.id} copyLabel="Copy article ID"/>}
      </WorkflowGroup>
      {hasNote&&<WorkflowGroup family="action" iconRows><WorkflowRow icon={FileText} label="Source note" onClick={()=>setStep('reading')}/></WorkflowGroup>}
      <p className="px-2 text-xs text-muted-foreground">Editing, publishing, importing, and deletion are not available yet.</p>
    </>}
    {step==='reading'&&<section className="surface-card rounded-card p-4 space-y-3">
      {String(news?.description||'').trim()&&<p className="text-sm leading-6 whitespace-pre-wrap break-words">{String(news.description).trim()}</p>}
      {String(news?.content||'').trim()&&String(news.content).trim()!==String(news?.description||'').trim()&&<p className="text-sm leading-7 whitespace-pre-wrap break-words text-muted-foreground">{String(news.content).trim()}</p>}
    </section>}
  </div>;
};

export const HealthNewsModal = ({ isOpen, onClose, news, relatedEntries=[] }) =>
  <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="News details" workflowActive onWorkflowClose={onClose}
    workflow={isOpen&&news?<HealthNewsRecordWorkflow key={news.id} {...{news,onClose,relatedEntries}}/>:null}/>;
