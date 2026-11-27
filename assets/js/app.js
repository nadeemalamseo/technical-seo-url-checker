(() => {
  "use strict";
  const urlForm=document.querySelector("#url-form"), urlInput=document.querySelector("#target-url"), urlStatus=document.querySelector("#url-status"), urlProgress=document.querySelector("#url-progress"), analyzeButton=urlForm.querySelector('button[type="submit"]'), clearButton=document.querySelector("#clear-url"), htmlPanel=document.querySelector("#html-inspection"), htmlForm=document.querySelector("#html-form"), htmlInput=document.querySelector("#html-source"), htmlStatus=document.querySelector("#html-status"), fileInput=document.querySelector("#html-file"), fileName=document.querySelector("#file-name"), clearHtmlButton=document.querySelector("#clear-html"), liveEvidence=document.querySelector("#live-evidence");
  function showStatus(el,msg,kind="info"){el.textContent=msg;el.dataset.kind=kind;el.classList.add("is-visible");}
  function hideStatus(el){el.textContent="";el.classList.remove("is-visible");delete el.dataset.kind;}
  function setBusy(busy){analyzeButton.disabled=busy;analyzeButton.textContent=busy?"Checking…":"Analyze URL";urlProgress.hidden=!busy;}
  function addEvidenceRow(list,label,value){const wrap=document.createElement("div");wrap.className="evidence-item";const term=document.createElement("dt");term.textContent=label;const detail=document.createElement("dd");detail.textContent=value===null||value===undefined||value===""?"Not available":String(value);wrap.append(term,detail);list.append(wrap);}
  function renderLiveEvidence(result){
    liveEvidence.replaceChildren();liveEvidence.hidden=false;
    const heading=document.createElement("h3");heading.className="evidence-title";heading.textContent="Live response evidence";
    const description=document.createElement("p");description.className="evidence-description";description.textContent="These are observable browser response details, not a complete SEO audit.";
    const list=document.createElement("dl");list.className="evidence-grid";
    addEvidenceRow(list,"HTTP response",result.status+(result.statusText?" "+result.statusText:""));
    addEvidenceRow(list,"Requested URL",result.requestedUrl);addEvidenceRow(list,"Response URL",result.finalUrl);
    addEvidenceRow(list,"Redirect observed",result.redirected?"Yes — a redirect response was exposed; the tool does not follow redirects":"No redirect response reported");
    addEvidenceRow(list,"Redirect Location",result.redirectLocation||"Not exposed by the browser");
    addEvidenceRow(list,"Content type",result.contentType);
    addEvidenceRow(list,"Content-Length header",result.contentLengthHeader?result.contentLengthHeader+" bytes (if supplied and readable)":"Not supplied or not readable");
    addEvidenceRow(list,"HTML bytes read",result.isHtml?result.bytesRead+(result.htmlTruncated?" (capped at 2 MiB)":""):"Not read — response was not HTML");
    addEvidenceRow(list,"HTML response",result.isHtml?(result.htmlTruncated?"HTML received; inspection was size-limited":"HTML received"):"Not identified as HTML");
    liveEvidence.append(heading,description,list);
    if(result.note){const note=document.createElement("p");note.className="evidence-note";note.textContent=result.note;liveEvidence.append(note);}
    const limitation=document.createElement("p");limitation.className="evidence-note";limitation.textContent="Limitations: redirects are not followed; the browser may hide cross-origin redirect destinations and response headers. This does not reveal search-engine selected canonicals or rendered/indexing decisions.";liveEvidence.append(limitation);
  }
  function revealHtmlFallback(message,kind="warning"){
    showStatus(urlStatus,message,kind);htmlPanel.classList.add("fallback-highlight");
    const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    htmlPanel.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"start"});
    htmlInput.focus({preventScroll:true});
    showStatus(htmlStatus,"Live checking could not provide readable page HTML. Paste or select the page source to continue. The HTML analysis engine will be added in Phase 4.","info");
  }
  urlForm.addEventListener("submit",async(event)=>{
    event.preventDefault();hideStatus(urlStatus);hideStatus(htmlStatus);liveEvidence.replaceChildren();liveEvidence.hidden=true;htmlPanel.classList.remove("fallback-highlight");
    const validation=window.MarketLatchLiveChecker.validateUrl(urlInput.value);
    if(!validation.ok){showStatus(urlStatus,validation.message,"warning");urlInput.focus();return;}
    urlInput.value=validation.url;setBusy(true);
    const requestController=new AbortController();
    activeRequest=requestController;
    try{
      const result=await window.MarketLatchLiveChecker.check(validation.url,{signal:requestController.signal});
      if(activeRequest!==requestController)return;
      if(!result.ok){if(result.fallback)revealHtmlFallback(result.message,"warning");else showStatus(urlStatus,result.message,"warning");return;}
      renderLiveEvidence(result);
      const isRedirect=result.status>=300&&result.status<400;
      const message=isRedirect
        ?"The browser exposed an HTTP redirect response (HTTP "+result.status+"). The tool stopped at the redirect instead of following it; the destination may not be visible to browser JavaScript."
        :result.responseOk
          ?"The browser received a readable HTTP response. The response details are shown below. HTML SEO analysis is not part of this phase yet."
          :"The browser received a readable HTTP error response (HTTP "+result.status+"). This is server response evidence, not by itself a complete SEO diagnosis.";
      showStatus(urlStatus,message,result.responseOk?"info":"warning");
      if(result.htmlTruncated||result.htmlUnreadable)revealHtmlFallback(result.note||"The HTML body could not be fully read by the browser. Continue with HTML Inspection.","warning");
      else if(!result.isHtml)showStatus(urlStatus,message+" The response is not HTML, so HTML-based checks are unavailable.","warning");
    }catch(_){revealHtmlFallback("The live check could not be completed in this browser. This may be caused by a browser/network restriction. It is not an SEO failure. Continue with HTML Inspection.","warning");}
    finally{if(activeRequest===requestController){activeRequest=null;setBusy(false);}}
  });
  clearButton.addEventListener("click",()=>{if(activeRequest){activeRequest.abort();activeRequest=null;}urlInput.value="";hideStatus(urlStatus);liveEvidence.replaceChildren();liveEvidence.hidden=true;htmlPanel.classList.remove("fallback-highlight");setBusy(false);urlInput.focus();});
  htmlForm.addEventListener("submit",(event)=>{
    event.preventDefault();
    if(!htmlInput.value.trim()&&!fileInput.files.length){showStatus(htmlStatus,"Paste HTML or choose an HTML file first.","warning");htmlInput.focus();return;}
    showStatus(htmlStatus,"The HTML parser is not implemented yet. Your pasted or selected source has not been read, processed or uploaded. Local HTML analysis is scheduled for Phase 4.","info");
  });
  fileInput.addEventListener("change",()=>{const file=fileInput.files&&fileInput.files[0];fileName.textContent=file?file.name:"No file selected";hideStatus(htmlStatus);});
  clearHtmlButton.addEventListener("click",()=>{htmlInput.value="";fileInput.value="";fileName.textContent="No file selected";hideStatus(htmlStatus);htmlInput.focus();});
})();
