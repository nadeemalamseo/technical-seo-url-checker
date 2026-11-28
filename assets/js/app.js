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
  function makeText(tag,className,value){const el=document.createElement(tag);if(className)el.className=className;el.textContent=value;return el;}
  function addReportIdentity(report){
    const identity=document.createElement("section");identity.className="report-identity";
    identity.append(makeText("div","report-kicker","MARKETLATCH · CLIENT REPORT"));
    identity.append(makeText("h2","report-main-title","Technical SEO URL Inspection Report"));
    identity.append(makeText("p","report-subtitle","Evidence-based inspection of one page's supplied HTML source."));
    const grid=document.createElement("div");grid.className="identity-grid";
    const fields=[
      {id:"report-client-name",label:"Client / business name",placeholder:"Enter client or business name",preview:"report-client-preview",previewLabel:"Prepared for"},
      {id:"report-provider-name",label:"Service provider name",placeholder:"Enter your name or agency",preview:"report-provider-preview",previewLabel:"Prepared by"}
    ];
    fields.forEach(field=>{
      const wrap=document.createElement("div");wrap.className="identity-field";
      const label=makeText("label","",field.label);label.htmlFor=field.id;
      const input=document.createElement("input");input.id=field.id;input.type="text";input.maxLength=120;input.placeholder=field.placeholder;input.autocomplete="off";
      const preview=makeText("p","identity-preview","");preview.dataset.emptyLabel=field.previewLabel;preview.id=field.preview;preview.hidden=true;
      input.addEventListener("input",()=>{preview.textContent=input.value.trim()?field.previewLabel+": "+input.value.trim():"";preview.hidden=!input.value.trim();});
      wrap.append(label,input,preview);grid.append(wrap);
    });
    const meta=document.createElement("dl");meta.className="report-meta";
    const addMeta=(label,value)=>{const wrap=document.createElement("div");wrap.className="report-meta-item";wrap.append(makeText("dt","",label),makeText("dd","",value));meta.append(wrap);};
    addMeta("Target URL",report.pageUrl);
    addMeta("Inspection date",new Date().toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}));
    addMeta("Analysis method",report.sourceLabel||"Supplied HTML source · local browser inspection");
    addMeta("HTML source size",report.sourceBytes.toLocaleString()+" bytes");
    identity.append(grid,meta);
    return identity;
  }
  function renderHtmlReport(report){
    htmlResults.replaceChildren();htmlResults.hidden=false;
    const identity=addReportIdentity(report);
    const heading=makeText("h3","evidence-title","Inspection findings");
    const intro=makeText("p","evidence-description",report.title+" · "+report.findings.length+" source-level checks · Parsed locally in this browser.");
    const counts={"PASS":0,"REVIEW":0,"ISSUE":0,"NOT CHECKED":0};report.findings.forEach(item=>counts[item.status]=(counts[item.status]||0)+1);
    const summary=document.createElement("div");summary.className="report-summary";
    [["PASS",counts.PASS],["REVIEW",counts.REVIEW],["ISSUE",counts.ISSUE],["NOT CHECKED",counts["NOT CHECKED"]]].forEach(([label,count])=>{
      const card=document.createElement("div");card.className="report-summary-card";
      card.append(makeText("strong","",String(count)),makeText("span","",label));summary.append(card);
    });
    const list=document.createElement("div");list.className="finding-list";
    report.findings.forEach(item=>{
      const card=document.createElement("article");card.className="finding-card";
      const top=document.createElement("div");top.className="finding-top";
      const name=makeText("h4","",item.label);
      const status=makeText("span","finding-status status-"+item.status.toLowerCase().replace(/\s+/g,"-"),item.status);
      top.append(name,status);
      card.append(top,makeText("p","finding-evidence","Evidence: "+item.evidence),makeText("p","finding-explanation","Assessment: "+item.explanation));list.append(card);
    });
    const limitHeading=makeText("h4","limitations-title","Scope and inspection limitations");
    const limitList=document.createElement("ul");limitList.className="report-limitations";
    report.limitations.forEach(value=>limitList.append(makeText("li","",value)));
    const note=makeText("p","report-disclaimer","This is a focused, source-level HTML inspection report. It is not a full technical SEO audit, does not verify Google indexing or rankings, and does not establish how search engines render or select canonical URLs.");
    const footer=document.createElement("div");footer.className="report-footer";footer.append(makeText("strong","report-footer-brand","MarketLatch"),makeText("span","","CONNECT. GROW. SUCCEED. · marketlatch.com"),makeText("small","","Generated locally in the browser. Client and provider names are not uploaded."));
    const exportButton=makeText("button","btn btn-primary export-button","Save branded PDF");
    exportButton.type="button";exportButton.addEventListener("click",()=>window.print());
    const hint=makeText("p","pdf-hint","Your browser's print dialog will open. Choose “Save as PDF” as the destination to create the PDF file.");
    htmlResults.append(identity,heading,intro,summary,list,limitHeading,limitList,note,footer,exportButton,hint);
    updateCounts(report.findings);
    htmlResults.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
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
        try{const localReport=window.MarketLatchHtmlInspector.inspect(result.html,validation.url);localReport.sourceLabel="Readable live response HTML";renderHtmlReport(localReport);}
        catch(_){showStatus(urlStatus,"The live response was received, but its HTML could not be parsed for local inspection. You can paste or upload the source below.","warning");}
      }
      const isRedirect=result.status>=300&&result.status<400;
      const message=isRedirect?"The browser exposed an HTTP redirect response (HTTP "+result.status+"). The tool stopped at the redirect instead of following it; the destination may not be visible to browser JavaScript.":result.responseOk?(result.isHtml&&result.html&&!result.htmlTruncated?"The browser received a readable HTTP response. Its HTML was inspected locally; source-level findings are shown below.":"The browser received a readable HTTP response. Response details are shown below."):"The browser received a readable HTTP error response (HTTP "+result.status+"). This is server response evidence, not by itself a complete SEO diagnosis.";
      showStatus(urlStatus,message,result.responseOk?"info":"warning");
      if(result.htmlTruncated||result.htmlUnreadable)revealHtmlFallback(result.note||"The HTML body could not be fully read. Continue with HTML Inspection.","warning");
      else if(!result.isHtml)showStatus(urlStatus,message+" The response is not HTML, so HTML-based checks are unavailable.","warning");
    }catch(_){revealHtmlFallback("The live check could not be completed in this browser. This may be caused by a browser/network restriction. It is not an SEO failure.","warning");}
    finally{if(activeRequest===requestController){activeRequest=null;setBusy(false);}}
  });
  clearButton.addEventListener("click",()=>{if(activeRequest){activeRequest.abort();activeRequest=null;}urlInput.value="";hideStatus(urlStatus);liveEvidence.replaceChildren();liveEvidence.hidden=true;htmlPanel.classList.remove("fallback-highlight");setBusy(false);urlInput.focus();});
  htmlForm.addEventListener("submit",async(event)=>{
    event.preventDefault();hideStatus(htmlStatus);
    htmlResults.replaceChildren();htmlResults.hidden=true;
    ["pass","review","issue","not-checked"].forEach(key=>document.querySelector("#count-"+key).textContent="—");
    try{
      let source="";const file=fileInput.files&&fileInput.files[0];
      if(file){const fileError=validateHtmlFile(file);if(fileError)throw new Error(fileError);source=await file.text();}else source=htmlInput.value;
      if(!source.trim())throw new Error("Paste HTML or choose an HTML file first.");
      const baseValidation=urlInput.value.trim()?window.MarketLatchLiveChecker.validateUrl(urlInput.value):null;
      const baseUrl=baseValidation&&baseValidation.ok?baseValidation.url:null;
      const report=window.MarketLatchHtmlInspector.inspect(source,baseUrl);
      report.sourceLabel=file?"Uploaded HTML file · local browser inspection":"Pasted HTML source · local browser inspection";
      renderHtmlReport(report);
      showStatus(htmlStatus,"HTML inspection complete. "+report.findings.length+" checks were assessed from the supplied source. The source stayed in your browser.","info");
    }catch(error){showStatus(htmlStatus,error&&error.message?error.message:"The HTML source could not be inspected.","warning");}
  });
  fileInput.addEventListener("change",()=>{const file=fileInput.files&&fileInput.files[0];fileName.textContent=file?file.name:"No file selected";hideStatus(htmlStatus);if(file){const error=validateHtmlFile(file);if(error)showStatus(htmlStatus,error,"warning");}});
  clearHtmlButton.addEventListener("click",()=>{htmlInput.value="";fileInput.value="";fileName.textContent="No file selected";hideStatus(htmlStatus);htmlResults.replaceChildren();htmlResults.hidden=true;["pass","review","issue","not-checked"].forEach(key=>document.querySelector("#count-"+key).textContent="—");htmlInput.focus();});
  // Fail closed: forms stay hidden unless all core event handlers initialize.
  urlForm.hidden = false;
  htmlForm.hidden = false;
})();