#!/usr/bin/env python3
"""Speech-only ASR audit of the exact authorized website media blobs.
Read the existing repo videos in-place; export only text, timings, and metadata.
No audio/video is generated, transmitted as an artifact, or played.
"""
import argparse, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
from difflib import SequenceMatcher
from faster_whisper import WhisperModel
import av
import numpy as np

ROOT=Path('published/trailers')
KNOWN={'h2l1-happiness-formula','nodia','vareth','eradyn','latitude-91-inside-or-outside'}

def git_blob(p):
 return subprocess.check_output(['git','hash-object',str(p)],text=True).strip()

def norm(t):
 return ' '.join(re.findall(r"[\w]+",t.casefold()))

def decode(p):
 resampler=av.AudioResampler(format='s16',layout='mono',rate=16000)
 outputs=[]
 with av.open(str(p),mode='r') as media:
  for frame in media.decode(audio=0):
   for converted in resampler.resample(frame):outputs.append(converted.to_ndarray().reshape(-1))
  for converted in resampler.resample(None):outputs.append(converted.to_ndarray().reshape(-1))
 if not outputs:return np.empty(0,dtype=np.float32)
 return np.concatenate(outputs).astype(np.float32)/32768.0

def transcribe(model,audio,lang=None):
 segments,info=model.transcribe(audio,language=lang,task='transcribe',beam_size=5,temperature=0.0,word_timestamps=True,vad_filter=True,vad_parameters={'min_silence_duration_ms':400,'speech_pad_ms':200},condition_on_previous_text=False,compression_ratio_threshold=2.4,log_prob_threshold=-1.0,no_speech_threshold=0.6)
 result=[]
 for seg in segments:
  result.append({'start':round(seg.start,3),'end':round(seg.end,3),'text':seg.text.strip(),'avg_logprob':round(seg.avg_logprob,4),'no_speech_prob':round(seg.no_speech_prob,4),'compression_ratio':round(seg.compression_ratio,3),'words':[{'start':round(w.start,3),'end':round(w.end,3),'word':w.word,'probability':round(w.probability,4)} for w in (seg.words or []) if w.start is not None and w.end is not None]})
 return {'language':info.language,'language_probability':round(info.language_probability,4),'duration':round(info.duration,3),'duration_after_vad':round(info.duration_after_vad,3),'segments':result}

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);ap.add_argument('--base-commit',required=True);ap.add_argument('--focus',nargs='*');ap.add_argument('--model',default='small');ap.add_argument('--secondary-model',default='base');args=ap.parse_args()
 paths=sorted(ROOT.glob('*.mp4'))
 assert len(paths)==36, f'Expected 36 approved media files, found {len(paths)}'
 out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
 expected=json.loads(Path('caption_qa/manifest.json').read_text())
 assert set(expected)=={p.name for p in paths}
 if args.focus:
  paths=[p for p in paths if p.stem in args.focus];assert len(paths)==len(args.focus)
 model=WhisperModel(args.model,device='cpu',compute_type='int8',cpu_threads=4,num_workers=1)
 second=WhisperModel(args.secondary_model,device='cpu',compute_type='int8',cpu_threads=4,num_workers=1)
 records=[]
 for p in paths:
  sha=git_blob(p);assert sha==expected[p.name],f'Media changed: {p.name}'
  with av.open(str(p),mode='r') as media:
   has_audio=bool(media.streams.audio)
   duration=media.duration / av.time_base if media.duration is not None else max((float(st.duration * st.time_base) for st in media.streams if st.duration is not None),default=0.0)
  assert duration>0, f'Invalid media duration: {p.name}'
  slug=p.stem
  record={'slug':slug,'git_blob':sha,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'duration':duration,'audio_stream':has_audio,'expected_narrated':slug in KNOWN}
  if has_audio:
   try:
    audio=decode(p);record['decoded_samples']=len(audio)
    if len(audio):
     first=transcribe(model,audio,'en' if slug in KNOWN else None);record['primary']=first
     if first['segments'] or slug in KNOWN:
      other=transcribe(second,audio,'en' if slug in KNOWN else None);record['secondary']=other
      a=norm(' '.join(s['text'] for s in first['segments']));b=norm(' '.join(s['text'] for s in other['segments']));record['agreement']=round(SequenceMatcher(None,a,b).ratio(),4) if a and b else 0.0
     del audio
   except Exception as exc:
    record['error']=f'{type(exc).__name__}: {exc}'
    print(f'{slug}: decode or ASR error: {record["error"]}',flush=True)
  records.append(record)
  (out/'audit.json').write_text(json.dumps({'base_commit':args.base_commit,'records':records},ensure_ascii=False,indent=2))
  print(f"{slug}: {'audio' if has_audio else 'silent'}; primary segments={len(record.get('primary',{}).get('segments',[]))}; agreement={record.get('agreement','n/a')}",flush=True)
 print(f'Completed {len(records)} exact media audits',flush=True)
 if any('error' in r for r in records):sys.exit(2)
if __name__=='__main__':main()
