import { execFile } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { UnprocessableEntityException } from '@nestjs/common';

const run = promisify(execFile);
const options = {timeout:90000,maxBuffer:1024*1024};

export async function reportText(bytes:Buffer, pdf:boolean) {
  const directory=await mkdtemp(join(tmpdir(),'clinical-report-'));
  try {
    const file=join(directory,pdf?'report.pdf':'scan.image');
    await writeFile(file,bytes,{mode:0o600});
    if(process.platform==='darwin') {
      return (await run('swift',[join(process.cwd(),'scripts','recognize-report.swift'),file],options)).stdout.trim();
    }
    if(!pdf) return (await run('tesseract',[file,'stdout'],options)).stdout.trim();
    const info=(await run('pdfinfo',[file],options)).stdout;
    const pages=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);
    if(!pages || pages>20) throw new Error('Page limit exceeded');
    const output:string[]=[];
    for(let page=1;page<=pages;page++){
      const selection=['-f',String(page),'-l',String(page)];
      let text=(await run('pdftotext',[...selection,file,'-'],options)).stdout.trim();
      if(!text){
        const prefix=join(directory,'page');
        await run('pdftoppm',[...selection,'-singlefile','-scale-to','2000','-png',file,prefix],options);
        text=(await run('tesseract',[prefix+'.png','stdout'],options)).stdout.trim();
      }
      output.push(text);
    }
    return output.join('\n');
  }catch{
    throw new UnprocessableEntityException('Text extraction failed. Check that the report is readable, unlocked, at most 20 pages, and that OCR is installed.');
  }finally{await rm(directory,{recursive:true,force:true})}
}
