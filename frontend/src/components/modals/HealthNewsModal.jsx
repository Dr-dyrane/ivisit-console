"use client";

import React from 'react';
import { Calendar, ExternalLink, Globe, Newspaper, Tag } from 'lucide-react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowActions, WorkflowGroup, WorkflowPrimary, WorkflowRow } from './hospital/HospitalWorkflowLayout';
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

export const HealthNewsModal = ({ isOpen, onClose, news }) => {
  const url=sourceUrl(news), imageUrl=String(news?.image_url||'').trim();
  const category=formatLabel(news?.category,'General'), source=String(news?.source||'').trim()||'Unknown source';
  const identity=NEWS_CATEGORY_IDENTITY[news?.category]||{};
  const publishedOn=formatNewsDate(news?.created_at);
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="News details" workflowActive onWorkflowClose={onClose} workflow={<>
    <WorkflowSheetHeader title="News details"/>
    <div className="space-y-4 pb-5" data-news-read>
      <section className="surface-card rounded-card p-4 space-y-3">
        {imageUrl&&<img key={news?.id} src={imageUrl} alt="" loading="lazy" className="h-44 w-full rounded-inner object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }}/>}
        <h3 className="text-xl font-semibold break-words">{String(news?.title||'').trim()||'Untitled health news'}</h3>
        <p className="text-sm leading-6 whitespace-pre-wrap text-muted-foreground">{String(news?.description||'').trim()||'No short summary was provided.'}</p>
      </section>
      <WorkflowGroup family="record" iconRows>
        <WorkflowRow icon={Newspaper} tone={news?.published===false?'warning':'success'} label="Status" trailingValue={news?.published===false?'Draft':'Published'}/>
        <WorkflowRow icon={identity.icon||Tag} tone={identity.tone} label="Category" trailingValue={category}/>
        <WorkflowRow icon={Globe} label="Source" trailingValue={source}/>
        <WorkflowRow icon={Calendar} label="Published" trailingValue={publishedOn||'Unknown'}/>
      </WorkflowGroup>
      <section className="surface-card rounded-card p-4 space-y-2">
        <h3 className="text-sm font-semibold">Source note</h3>
        <p className="text-sm leading-7 whitespace-pre-wrap break-words">{String(news?.content||'').trim()||'Full article text is not available for this source.'}</p>
      </section>
      {url&&<WorkflowActions><WorkflowPrimary type="button" onClick={()=>window.open(url,'_blank','noopener,noreferrer')}><ExternalLink className="mr-2 h-4 w-4"/>Visit source</WorkflowPrimary></WorkflowActions>}
    </div>
  </>}/>;
};
