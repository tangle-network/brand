/**
 * The package's one clipboard writer. CopyButton, bindCopyButton, copyText and CodeRunPanel all
 * use it; @tangle-network/ui/code-presentation re-exports it.
 * The legacy fallback runs only when the Clipboard API is absent, so a refused
 * permission stays a visible failure instead of a second attempt.
 */
export async function writeClipboard(text:string):Promise<void> {
 if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return;}
 const active=document.activeElement as HTMLElement|null,selection=document.getSelection();
 const ranges=selection?Array.from({length:selection.rangeCount},(_,i)=>selection.getRangeAt(i).cloneRange()):[];
 const field=document.createElement("textarea");field.value=text;field.readOnly=true;field.tabIndex=-1;
 field.setAttribute("aria-hidden","true");field.style.position="fixed";field.style.left="-9999px";
 document.body.append(field);
 try {field.select();if(!document.execCommand?.("copy"))throw Error("Clipboard unavailable");}
 finally {field.remove();active?.focus({preventScroll:true});if(selection){selection.removeAllRanges();for(const range of ranges)selection.addRange(range);}}
}

/** Copy text through writeClipboard. Returns false instead of throwing. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await writeClipboard(text);
    return true;
  } catch {
    return false;
  }
}
