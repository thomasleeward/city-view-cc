'use client';

import { useEffect,useState } from 'react';
import type { GroupCard,GroupsElementOptions } from './group-elements';
import './group-collection.css';

type Result={groups:Omit<GroupCard,'tags'>[];total:number};
export function GroupCollection({site,element,api}:{site:string;element:GroupsElementOptions;api?:string}) {
  const size=element.pageSize??9;
  const endpoint=api??`https://login.proofcreatives.com/api/public/groups/${encodeURIComponent(site)}`;
  const filters=element.tagFilter?JSON.stringify(element.tagFilter):'';
  const key=JSON.stringify([endpoint,filters,size]);
  const [paging,setPaging]=useState({key,page:1});
  const page=paging.key===key?paging.page:1;
  const requestKey=`${key}/${page}`;
  const [state,setState]=useState<{key:string;result?:Result}|null>(null);
  const current=state?.key===requestKey?state:null;
  useEffect(()=>{
    const controller=new AbortController();
    const url=new URL(endpoint,window.location.origin);
    url.searchParams.set('page',String(page));url.searchParams.set('size',String(size));
    if (filters) url.searchParams.set('filter',filters);
    async function read() {
      try {
        const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
        if (!response.ok) throw new Error('Groups unavailable.');
        const result:Result=await response.json();
        if (!controller.signal.aborted) setState({key:requestKey,result});
      } catch {if (!controller.signal.aborted) setState({key:requestKey});}
    }
    void read();
    return ()=>controller.abort();
  },[endpoint,filters,requestKey,page,size]);

  if (!current) return <p role="status" className="proof-groups-status">Loading groups…</p>;
  if (!current.result) return <p className="proof-groups-status">Groups are temporarily unavailable.</p>;
  const {groups,total}=current.result;
  return <div className="proof-group-collection">
    {groups.length===0?<p className="proof-groups-status">No groups found.</p>:<div className="proof-group-grid">
      {groups.map(group=><article className="proof-group-card" key={group.id}>
        {group.image&&<img src={group.image} alt={group.imageAlt??''} loading="lazy" decoding="async"/>}
        <div className="proof-group-copy">
          <h3>{group.name}</h3>
          {group.schedule&&<p className="proof-group-meet">{group.schedule}</p>}
          {group.description&&<p>{group.description}</p>}
          <a href={group.url} aria-label={`View group: ${group.name}`}>View group <span aria-hidden="true">↗</span></a>
        </div>
      </article>)}
    </div>}
    {(page>1||total>size)&&<nav className="proof-group-pagination" aria-label="Groups pages">
      <button type="button" disabled={page===1} onClick={()=>setPaging({key,page:page-1})}>Previous</button>
      <span>Page {page}</span>
      <button type="button" disabled={page*size>=total} onClick={()=>setPaging({key,page:page+1})}>Next</button>
    </nav>}
  </div>;
}
