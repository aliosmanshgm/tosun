/* Consolidated EV workflow: derives UI guidance from live controllers, never validates or calculates a route. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.TOSUNJourneyFlow=m;})(globalThis,function(){'use strict';
const steps=['itinerary','alternatives','energy','verify','transfer'];
const labels={itinerary:'Duraklar',alternatives:'Yol seçimi',energy:'EV planı',verify:'Son kontrol',transfer:'GEZ / aktarım'};
function derive(x={}){
 const state={itinerary:x.itinerary?'done':'pending',alternatives:x.candidate?'done':x.road||x.plan?'optional':x.candidates?'ready':'optional',energy:x.plan?'done':'pending',verify:x.verified?'done':x.failed?'failed':x.eligible?'optional':'pending',transfer:x.eligible?'ready':'pending'};
 const make=(step,action,message,detail='')=>({step,action,message,detail,states:{...state,[step]:state[step]==='done'?'done':state[step]==='failed'?'failed':action==='wait'?'running':'current'}});
 if(!x.active)return make('itinerary','none','Yolculuk planlayıcı etkin değil.');
 if(x.editing)return make('itinerary','draft','Haritada durak taslağı düzenleniyor.','Uygula veya iptal et; taslak henüz aktif yolculuk değil.');
 if(x.busy){const step=x.discoveryBusy?'alternatives':x.verificationBusy?'verify':'energy';return make(step,'wait',x.busyMessage||'İşlem devam ediyor.','İptal / ilerleme bilgisi mevcut işlem bölümünde.');}
 if(!x.itinerary)return make('itinerary','itinerary','Başlangıç, varış ve varsa ara durakları tamamlayın.',x.inputError||'');
 if(x.browsing){state.transfer='pending';state.verify=x.failed?'failed':'pending';state.energy=x.plan?'optional':'pending';const previous=x.plan||x.road?' Mevcut yolculuk korunuyor; yeni adayı seçin veya mevcut plana dönün.':'';
  if(x.previewTitle==='Keşif taslağı'||!x.candidates)return make('alternatives','alternatives',x.previewTitle==='Keşif taslağı'?'Keşif taslağı henüz hesaplanmış bir güzergâh değil.':'Henüz yol adayı yok.','Yol seçeneklerini getirin.'+previous);
  if(x.candidatesFresh===false)return make('alternatives','alternatives','Yol adaylarının geçerlilik süresi doldu.','Seçenekleri yeniden sorgulayın.'+previous);
  if(x.candidates>1&&!x.compared&&!x.roadOnly){if(!x.socConfirmed)return make('alternatives','preferences','Yol adayları hazır. EV karşılaştırması için hareket SOC değerini teyit edin.','İsterseniz doğrudan yol kartından da seçim yapabilirsiniz.'+previous);if(x.canCompare)return make('alternatives','compare','Yol adayları hazır. İsterseniz EV ölçütleriyle karşılaştırın.','Bu işlem rakım ve seçiliyse hava kotasını kullanır; yalnız seçilen yol nihai planlanır.'+previous);}
  return make('alternatives','alternatives',x.compared?'EV ön tahminleri hazır; kullanacağınız yolu seçin.':'Alternatif güzergâhı inceliyorsunuz.','Yol kartındaki Bu yolu seç düğmesini kullanın.'+previous);}
 if(x.roadOnly){if(x.road){state.energy='optional';return make('energy','api','Yalnız yol geometrisi hazır.','EV hesabı için bağımsız rakım sağlayıcısını seçin: Open-Meteo, yerel DEM veya karma.');}return make('energy','calculate','Yalnız yol modunda güzergâhı hesaplayın.','Bu mod enerji, SOC veya şarj doğrulaması yapmaz.');}
 if(!x.socConfirmed)return make('energy','preferences','Hareket SOC değerini kontrol edip teyit edin.','Enerji karşılaştırması ve EV planı aynı hareket SOC değerini kullanır.');
 if(x.failed)return make('verify',x.canVerify?'verify':'calculate','Son kontrol başarısız; bu plan araca aktarılamaz.',x.failureReason||'Teknik ayrıntıları inceleyin.');
 if(x.stale){state.energy='pending';state.verify='pending';state.transfer='pending';return make('energy','calculate','Yolculuk verileri değişti.','Güncel ayarlarla yeniden hesaplayın.');}
 if(x.pilot&&x.plan&&(x.verified||!x.canVerify))return make('verify','result',x.verified?'TomTom pilot yol ve hava kontrolü tamamlandı.':'TomTom pilot planı hazır.','Arşiv ve GEZ/aktarım lisans teyidine kadar kapalı.');
 if(x.eligible)return make('transfer','export',x.verified?'Dinamik yol / hava kontrolü tamamlandı.':'Şarjsız model tahmini aktarıma uygun.','GEZ için koordinat kopyalama, yedek DC ve diğer navigasyon seçenekleri. Harici navigasyon kendi yolunu hesaplar.');
 if(x.plan){return make('verify',x.canVerify?'verify':'result','EV ön planı hazır; nihai kontrolü tamamlayın.','Gerçek yol ve hava hesabı sonrası aktarım uygunluğu denetlenir.');}
 if(x.retry)return make('energy','retry','Önceki hesaplama aşaması tamamlanamadı.','Girdiler değişmediyse başarısız aşamadan devam edin.');
 if(x.expiredCandidate)return make('alternatives','alternatives','Seçili adayın yol geçerliliği doldu.','Seçenekleri yeniden sorgulayın veya seçili güzergâhtan vazgeçin.');
 return make('energy','calculate',x.candidate?'Seçili güzergâhla EV planını oluşturun.':'EV yolculuğunu hesaplayın veya isteğe bağlı alternatifleri inceleyin.','Yalnız yol seçimi yeni rakım veya hava isteği oluşturmaz.');
}
return {steps,labels,derive};});
