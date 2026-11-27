(() => {
  "use strict";
  const urlForm=document.querySelector("#url-form"), urlInput=document.querySelector("#target-url"), urlStatus=document.querySelector("#url-status"), urlProgress=document.querySelector("#url-progress"), analyzeButton=urlForm.querySelector('button[type="submit"]'), clearButton=document.querySelector("#clear-url"), htmlPanel=document.querySelector("#html-inspection"), htmlForm=document.querySelector("#html-form"), htmlInput=document.querySelector("#html-source"), htmlStatus=document.querySelector("#html-status"), fileInput=document.querySelector("#html-file"), fileName=document.querySelector("#file-name"), clearHtmlButton=document.querySelector("#clear-html"), liveEvidence=document.querySelector("#live-evidence"), htmlResults=document.querySelector("#html-results");
  let activeRequest=null;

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
    addEvidenceRow(list,"Redirect observed",result.redirected?"Yes — redirect response exposed; not followed":"No redirect response reported");
    addEvidenceRow(list,"Redirect Location",result.redirectLocation||"Not exposed by the browser");
    addEvidenceRow(list,"Content type",result.contentType);
    addEvidenceRow(list,"Content-Length header",result.contentLengthHeader?result.contentLengthHeader+" bytes (if supplied and readable)":"Not supplied or not readable");
    addEvidenceRow(list,"HTML bytes read",result.isHtml?result.bytesRead+(result.htmlTruncated?" (capped at 2 MiB)":""):"Not read — response was not HTML");
    addEvidenceRow(list,"HTML response",result.isHtml?(result.bytesRead>0?(result.htmlTruncated?"HTML body received; inspection was size-limited":"HTML body received"):"HTML response type detected; no HTML body bytes read"):"Not identified as HTML");
    liveEvidence.append(heading,description,list);
    if(result.note){const note=document.createElement("p");note.className="evidence-note";note.textContent=result.note;liveEvidence.append(note);}
    const limitation=document.createElement("p");limitation.className="evidence-note";limitation.textContent="Limitations: redirects are not followed; the browser may hide cross-origin redirect destinations and response headers. This does not reveal search-engine selected canonicals or rendered/indexing decisions.";liveEvidence.append(limitation);
  }
  function revealHtmlFallback(message,kind="warning"){
    showStatus(urlStatus,message,kind);htmlPanel.classList.add("fallback-highlight");
    const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    htmlPanel.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"start"});
    htmlInput.focus({preventScroll:true});
    showStatus(htmlStatus,"Live checking could not provide readable page HTML. Paste or select the page source to continue with local inspection.","info");
  }
  function updateCounts(findings){
    const counts={"PASS":0,"REVIEW":0,"ISSUE":0,"NOT CHECKED":0};
    findings.forEach(item=>{counts[item.status]=(counts[item.status]||0)+1;});
    document.querySelector("#count-pass").textContent=counts.PASS;
    document.querySelector("#count-review").textContent=counts.REVIEW;
    document.querySelector("#count-issue").textContent=counts.ISSUE;
    document.querySelector("#count-not-checked").textContent=counts["NOT CHECKED"];
  }
  function renderHtmlReport(report){
    htmlResults.replaceChildren();htmlResults.hidden=false;
    const heading=document.createElement("h3");heading.className="evidence-title";heading.textContent="HTML inspection findings";
    const intro=document.createElement("p");intro.className="evidence-description";intro.textContent=report.title+" · "+report.sourceBytes.toLocaleString()+" source bytes · "+(report.sourceLabel||"Supplied HTML source")+" · Page URL: "+report.pageUrl+" · Parsed locally in this browser.";
    const list=document.createElement("div");list.className="finding-list";
    report.findings.forEach(item=>{
      const card=document.createElement("article");card.className="finding-card";
      const top=document.createElement("div");top.className="finding-top";
      const name=document.createElement("h4");name.textContent=item.label;
      const status=document.createElement("span");status.className="finding-status status-"+item.status.toLowerCase().replace(/\s+/g,"-");status.textContent=item.status;
      top.append(name,status);
      const evidence=document.createElement("p");evidence.className="finding-evidence";evidence.textContent=item.evidence;
      const explanation=document.createElement("p");explanation.className="finding-explanation";explanation.textContent=item.explanation;
      card.append(top,evidence,explanation);list.append(card);
    });
    const limitHeading=document.createElement("h4");limitHeading.className="limitations-title";limitHeading.textContent="Inspection limitations";
    const limitList=document.createElement("ul");limitList.className="report-limitations";
    report.limitations.forEach(value=>{const li=document.createElement("li");li.textContent=value;limitList.append(li);});
    const exportButton=document.createElement("button");exportButton.type="button";exportButton.className="btn btn-primary export-button";exportButton.textContent="Download TXT report";
    exportButton.addEventListener("click",()=>downloadTextReport(report));
    htmlResults.append(heading,intro,list,limitHeading,limitList,exportButton);
    updateCounts(report.findings);
    htmlResults.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  }
  function downloadTextReport(report){
    const lines=["MARKETLATCH — TECHNICAL SEO URL CHECKER","LOCAL HTML INSPECTION REPORT","", "Document: "+report.title,"Page URL: "+report.pageUrl,"Source size: "+report.sourceBytes+" bytes","Generated: "+new Date().toISOString(),"","FINDINGS"];
    report.findings.forEach(item=>lines.push("", "["+item.status+"] "+item.label,"Evidence: "+item.evidence,"Assessment: "+item.explanation));
    lines.push("","LIMITATIONS",...report.limitations.map((x,i)=>(i+1)+". "+x));
    lines.push("","This report reflects only the HTML source supplied for local inspection.");
    const blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});
    const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="marketlatch-html-inspection-report.txt";
    document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  }
  function validateHtmlFile(file){
    if(!file)return "Choose an HTML file first.";
    const name=file.name.toLowerCase();
    if(!/\.html?$/.test(name))return "Only .html and .htm files are supported.";
    if(file.type && !/^(text\/html|application\/xhtml\+xml|application\/octet-stream)$/i.test(file.type))return "The selected file's MIME type is not recognized as HTML.";
    if(file.size===0)return "The selected HTML file is empty.";
    if(file.size>window.MarketLatchHtmlInspector.limits.maxSourceBytes)return "The selected file exceeds the 2 MiB limit.";
    return "";
  }

  urlForm.addEventListener("submit",async(event)=>{
    event.preventDefault();hideStatus(urlStatus);hideStatus(htmlStatus);liveEvidence.replaceChildren();liveEvidence.hidden=true;htmlResults.replaceChildren();htmlResults.hidden=true;["pass","review","issue","not-checked"].forEach(key=>document.querySelector("#count-"+key).textContent="—");htmlPanel.classList.remove("fallback-highlight");
    const validation=window.MarketLatchLiveChecker.validateUrl(urlInput.value);
    if(!validation.ok){showStatus(urlStatus,validation.message,"warning");urlInput.focus();return;}
    urlInput.value=validation.url;setBusy(true);
    const requestController=new AbortController();activeRequest=requestController;
    try{
      const result=await window.MarketLatchLiveChecker.check(validation.url,{signal:requestController.signal});
      if(activeRequest!==requestController)return;
      if(!result.ok){if(result.fallback)revealHtmlFallback(result.message,"warning");else showStatus(urlStatus,result.message,"warning");return;}
      renderLiveEvidence(result);
      if(result.isHtml&&result.html&&!result.htmlTruncated){
        try{
          const localReport=window.MarketLatchHtmlInspector.inspect(result.html,validation.url);
          localReport.sourceLabel="Readable live response HTML";
          renderHtmlReport(localReport);
        }catch(_){
          showStatus(urlStatus,"The live response was received, but its HTML could not be parsed for local inspection. You can paste or upload the source below.","warning");
        }
      }
      const isRedirect=result.status>=300&&result.status<400;
      const message=isRedirect?"The browser exposed an HTTP redirect response (HTTP "+result.status+"). The tool stopped at the redirect instead of following it; the destination may not be visible to browser JavaScript.":result.responseOk?(result.isHtml&&result.html&&!result.htmlTruncated?"The browser received a readable HTTP response. Its HTML was inspected locally; source-level findings are shown below.":"The browser received a readable HTTP response. Response details are shown below."):"The browser received a readable HTTP error response (HTTP "+result.status+"). This is server response evidence, not by itself a complete SEO diagnosis.";
      showStatus(urlStatus,message,result.responseOk?"info":"warning");
      if(result.htmlTruncated||result.htmlUnreadable)revealHtmlFallback(result.note||"The HTML body could not be fully read. Continue with HTML Inspection.","warning");
      else if(!result.isHtml)showStatus(urlStatus,message+" The response is not HTML, so HTML-based checks are unavailable.","warning");
    }catch(_){revealHtmlFallback("The live check could not be completed in this browser. This may be caused by a browser/network restriction. It is not an SEO failure. Continue with HTML Inspection.","warning");}
    finally{if(activeRequest===requestController){activeRequest=null;setBusy(false);}}
  });
  clearButton.addEventListener("click",()=>{if(activeRequest){activeRequest.abort();activeRequest=null;}urlInput.value="";hideStatus(urlStatus);liveEvidence.replaceChildren();liveEvidence.hidden=true;htmlPanel.classList.remove("fallback-highlight");setBusy(false);urlInput.focus();});
  htmlForm.addEventListener("submit",async(event)=>{
    event.preventDefault();hideStatus(htmlStatus);
    try{
      let source="";
      const file=fileInput.files&&fileInput.files[0];
      if(file){
        const fileError=validateHtmlFile(file);if(fileError)throw new Error(fileError);
        source=await file.text();
      }else source=htmlInput.value;
      if(!source.trim())throw new Error("Paste HTML or choose an HTML file first.");
      const baseValidation=urlInput.value.trim()?window.MarketLatchLiveChecker.validateUrl(urlInput.value):null;
      const baseUrl=baseValidation&&baseValidation.ok?baseValidation.url:null;
      const report=window.MarketLatchHtmlInspector.inspect(source,baseUrl);
      renderHtmlReport(report);
      showStatus(htmlStatus,"HTML inspection complete. "+report.findings.length+" checks were assessed from the supplied source. The source stayed in your browser.","info");
    }catch(error){showStatus(htmlStatus,error&&error.message?error.message:"The HTML source could not be inspected.","warning");}
  });
  fileInput.addEventListener("change",()=>{const file=fileInput.files&&fileInput.files[0];fileName.textContent=file?file.name:"No file selected";hideStatus(htmlStatus);if(file){const error=validateHtmlFile(file);if(error)showStatus(htmlStatus,error,"warning");}});
  clearHtmlButton.addEventListener("click",()=>{htmlInput.value="";fileInput.value="";fileName.textContent="No file selected";hideStatus(htmlStatus);htmlResults.replaceChildren();htmlResults.hidden=true;["pass","review","issue","not-checked"].forEach(key=>document.querySelector("#count-"+key).textContent="—");htmlInput.focus();});
})();