"use client";

import React, { useEffect, useState } from 'react';
import { Calendar, FileText, Globe, Newspaper, Tag } from 'lucide-react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowGroup, WorkflowRow } from './hospital/HospitalWorkflowLayout';
import { CopilotActionButton, createHealthNewsGuidanceRequest } from '../../features/copilot';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { NEWS_CATEGORY_IDENTITY } from '../pages/health-news/healthNewsPageModel';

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

export const HealthNewsModal = ({ isOpen, onClose, news, relatedEntries=[] }) => {
  const [reading,setReading]=useState(false);
  useEffect(()=>setReading(false),[news?.id,isOpen]);
  const url=sourceUrl(news), imageUrl=String(news?.image_url||'').trim();
  const category=formatLabel(news?.category,'General'), source=String(news?.source||'').trim()||'Unknown source';
  const identity=NEWS_CATEGORY_IDENTITY[news?.category]||{};
  const CategoryIcon=identity.icon||Newspaper, status=news?.published===true?'Published':news?.published===false?'Draft':'Unknown status';
  const publishedOn=formatNewsDate(news?.created_at);
  const title=reading?'Source note':'News details';
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title={title} workflowActive onWorkflowClose={onClose} workflow={<>
    <WorkflowSheetHeader title={title} onBack={reading?()=>setReading(false):undefined}/>
    <div className="space-y-3 pb-5" data-news-read>
      {!reading&&<>
        <section className="surface-card rounded-card p-4 space-y-3" data-news-overview>
          <div className="flex items-center gap-3">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.tone]||ROW_IDENTITY_TONES.muted}`}><CategoryIcon className="h-6 w-6" aria-hidden="true"/></span>
            <div className="min-w-0"><h3 className="text-lg font-semibold break-words">{String(news?.title||'').trim()||'Untitled health news'}</h3><p className="text-xs text-muted-foreground">{status}</p></div>
          </div>
          {imageUrl&&<img key={news?.id} src={imageUrl} alt="" loading="lazy" className="h-44 w-full rounded-inner object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }}/>}
        </section>
        <WorkflowGroup family="record" iconRows>
          <WorkflowRow icon={CategoryIcon} tone={identity.tone} label="Category" trailingValue={category}/>
          <WorkflowRow icon={Globe} label="Source" trailingValue={source}/>
          <WorkflowRow icon={Calendar} label="Published" trailingValue={publishedOn||'Unknown'}/>
        </WorkflowGroup>
        <WorkflowGroup family="action" iconRows>
          {(String(news?.description||'').trim()||String(news?.content||'').trim())&&<WorkflowRow icon={FileText} label="Source note" onClick={()=>setReading(true)}/>}
          {url&&<WorkflowRow icon={Globe} label="Visit source" href={url}/>}
        </WorkflowGroup>
        {news?.id&&<CopilotActionButton label="Review with Copilot" compact request={createHealthNewsGuidanceRequest({article:news,relatedEntries})} onBeforeOpen={onClose}/>}
      </>}
      {reading&&<section className="surface-card rounded-card p-4 space-y-3">
        {String(news?.description||'').trim()&&<p className="text-sm leading-6 whitespace-pre-wrap break-words">{String(news.description).trim()}</p>}
        {String(news?.content||'').trim()&&String(news.content).trim()!==String(news?.description||'').trim()&&<p className="text-sm leading-7 whitespace-pre-wrap break-words text-muted-foreground">{String(news.content).trim()}</p>}
      </section>}
    </div>
  </>}/>;
};
