// Pilote de référence : rend des séquences de notes avec le VRAI Open303 (MIT, Robin Schmidt) -> flottants 32 bits bruts, 44100 Hz mono.
#include "rosic_Open303.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
using namespace rosic;
// usage: drv cutoffHz res% envmod% decayMs accent% slideMs  scenario
int main(int argc,char**argv){
  double cut=atof(argv[1]),res=atof(argv[2]),env=atof(argv[3]),dec=atof(argv[4]),acc=atof(argv[5]),sl=atof(argv[6]);
  int scen=atoi(argv[7]);
  Open303 o; o.setSampleRate(44100.0);
  o.setCutoff(cut); o.setResonance(res); o.setEnvMod(env); o.setDecay(dec); o.setAccent(acc); o.setSlideTime(sl); o.setVolume(-6.0);
  o.setWaveform(0.0);
  const int sr=44100; int stepN=(int)(sr*0.125); // 120 BPM, doubles-croches
  std::vector<float> out;
  struct Ev{int step;int note;int vel;}; // vel 0 = note-off
  std::vector<Ev> ev;
  if(scen==0){ // notes simples, non accentuées, 8 pas
    int n[8]={36,36,48,36,39,36,43,36}; for(int i=0;i<8;i++){ev.push_back({i*2,n[i],64});ev.push_back({i*2+1,n[i],0});} }
  else if(scen==1){ // accents
    int n[8]={36,36,48,36,39,36,43,36}; for(int i=0;i<8;i++){ev.push_back({i*2,n[i],(i%2)?127:64});ev.push_back({i*2+1,n[i],0});} }
  else { // slides : note-on suivant AVANT note-off précédent
    ev.push_back({0,36,64});ev.push_back({2,43,64});ev.push_back({3,36,0});ev.push_back({4,43,0});ev.push_back({4,48,64});ev.push_back({6,48,0});ev.push_back({8,36,127});ev.push_back({10,36,0}); }
  int total=20*stepN; size_t k=0;
  for(int s=0;s<total;s++){
    while(k<ev.size() && ev[k].step*stepN==s){ o.noteOn(ev[k].note,ev[k].vel,0.0); k++; }
    out.push_back((float)o.getSample());
  }
  fwrite(out.data(),4,out.size(),stdout); return 0; }
