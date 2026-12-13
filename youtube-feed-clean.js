(function () {
  "use strict";
  var MAX_BYTES=4*1024*1024;
  var SCHEMA={"youtube.response.browse.Browse":[{"no":1,"name":"responseContext","kind":"message","repeat":false,"child":"youtube.component.ResponseContext","scalar":null},{"no":9,"name":"content","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null},{"no":10,"name":"onResponseReceivedAction","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null}],"youtube.response.next.Next":[{"no":7,"name":"content","kind":"message","repeat":false,"child":"youtube.response.next.Content","scalar":null},{"no":8,"name":"onResponseReceivedAction","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null}],"youtube.response.player.Player":[{"no":7,"name":"adPlacements","kind":"message","repeat":true,"child":"youtube.response.player.AdPlacement","scalar":null},{"no":2,"name":"playabilityStatus","kind":"message","repeat":false,"child":"youtube.response.player.PlayabilityStatus","scalar":null},{"no":9,"name":"playbackTracking","kind":"message","repeat":false,"child":"youtube.response.player.PlaybackTracking","scalar":null},{"no":10,"name":"captions","kind":"message","repeat":false,"child":"youtube.response.player.Captions","scalar":null},{"no":68,"name":"adSlots","kind":"message","repeat":true,"child":"youtube.response.player.AdSlot","scalar":null}],"youtube.response.search.Search":[{"no":4,"name":"content","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null},{"no":7,"name":"onResponseReceivedCommand","kind":"message","repeat":false,"child":"youtube.response.search.OnResponseReceivedCommand","scalar":null}],"youtube.response.shorts.Shorts":[{"no":2,"name":"entries","kind":"message","repeat":true,"child":"youtube.response.shorts.Entry","scalar":null}],"youtube.response.guide.Guide":[{"no":4,"name":"labelItems","kind":"message","repeat":true,"child":"youtube.response.guide.Item","scalar":null},{"no":6,"name":"iconItems","kind":"message","repeat":true,"child":"youtube.response.guide.Item","scalar":null}],"youtube.response.setting.Setting":[{"no":6,"name":"settingItems","kind":"message","repeat":true,"child":"youtube.response.setting.SettingItem","scalar":null},{"no":7,"name":"CollectionItems","kind":"message","repeat":true,"child":"youtube.response.setting.SettingItem","scalar":null}],"youtube.response.watch.Watch":[{"no":1,"name":"contents","kind":"message","repeat":true,"child":"youtube.response.watch.Content","scalar":null}],"youtube.response.config.Config":[{"no":1,"name":"response_context","kind":"message","repeat":false,"child":"youtube.response.config.ResponseContext","scalar":null}],"youtube.component.ResponseContext":[{"no":6,"name":"serviceTrackingParams","kind":"message","repeat":true,"child":"youtube.component.ServiceTrackingParam","scalar":null}],"youtube.response.browse.Content":[{"no":58173949,"name":"singleColumnResultsRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.SingleColumnResultsRenderer","scalar":null},{"no":153515154,"name":"elementRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ElementRenderer","scalar":null},{"no":49399797,"name":"sectionListRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.SectionListRenderer","scalar":null}],"youtube.response.next.Content":[{"no":51779735,"name":"nextResult","kind":"message","repeat":false,"child":"youtube.response.next.NextResult","scalar":null}],"youtube.response.player.AdPlacement":[{"no":84813246,"name":"adPlacementRenderer","kind":"message","repeat":false,"child":"youtube.response.player.AdPlacementRenderer","scalar":null}],"youtube.response.player.PlayabilityStatus":[{"no":21,"name":"pictureInPictureRender","kind":"message","repeat":false,"child":"youtube.response.player.PictureInPictureSupportedRenderer","scalar":null},{"no":11,"name":"backgroundPlayerRender","kind":"message","repeat":false,"child":"youtube.response.player.BackgroundSupportedRenderer","scalar":null}],"youtube.response.player.PlaybackTracking":[{"no":1,"name":"videostatsPlaybackUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":2,"name":"videostatsDelayplayUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":3,"name":"videostatsWatchtimeUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":4,"name":"ptrackingUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":5,"name":"qoeUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":13,"name":"atrUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":15,"name":"videostatsEngageUrl","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null},{"no":18,"name":"pageadViewthroughconversion","kind":"message","repeat":false,"child":"youtube.response.player.Tracking","scalar":null}],"youtube.response.player.Captions":[{"no":51621377,"name":"playerCaptionsTrackListRenderer","kind":"message","repeat":false,"child":"youtube.response.player.PlayerCaptionsTrackListRenderer","scalar":null}],"youtube.response.player.AdSlot":[{"no":424701016,"name":"render","kind":"message","repeat":false,"child":"youtube.response.player.AdSlot.Render","scalar":null}],"youtube.response.search.OnResponseReceivedCommand":[{"no":50195462,"name":"itemSectionRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ItemSectionRenderer","scalar":null},{"no":49399797,"name":"appendContinuationItemsAction","kind":"message","repeat":false,"child":"youtube.response.browse.SectionListRenderer","scalar":null}],"youtube.response.shorts.Entry":[{"no":1,"name":"command","kind":"message","repeat":false,"child":"youtube.response.shorts.Command","scalar":null}],"youtube.response.guide.Item":[{"no":117866661,"name":"guideSectionRenderer","kind":"message","repeat":false,"child":"youtube.response.guide.GuideSectionRenderer","scalar":null}],"youtube.response.setting.SettingItem":[{"no":88478200,"name":"backgroundPlayBackSettingRenderer","kind":"message","repeat":false,"child":"youtube.response.setting.BackgroundPlayBackSettingRenderer","scalar":null},{"no":66930374,"name":"settingCategoryCollectionRenderer","kind":"message","repeat":false,"child":"youtube.response.setting.SettingCategoryCollectionRenderer","scalar":null}],"youtube.response.watch.Content":[{"no":2,"name":"player","kind":"message","repeat":false,"child":"youtube.response.player.Player","scalar":null},{"no":3,"name":"next","kind":"message","repeat":false,"child":"youtube.response.next.Next","scalar":null}],"youtube.response.config.ResponseContext":[{"no":16,"name":"globalConfigGroup","kind":"message","repeat":false,"child":"youtube.response.config.GlobalConfigGroup","scalar":null}],"youtube.component.ServiceTrackingParam":[{"no":1,"name":"service","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":2,"name":"params","kind":"message","repeat":true,"child":"youtube.component.Param","scalar":null}],"youtube.response.browse.SingleColumnResultsRenderer":[{"no":1,"name":"tabs","kind":"message","repeat":true,"child":"youtube.response.browse.BrowseTabSupportedRenderer","scalar":null}],"youtube.response.browse.ElementRenderer":[{"no":172660663,"name":"videoRendererContent","kind":"message","repeat":false,"child":"youtube.response.browse.VideoRendererContent","scalar":null}],"youtube.response.browse.SectionListRenderer":[{"no":1,"name":"sectionListSupportedRenderers","kind":"message","repeat":true,"child":"youtube.response.browse.SectionListSupportedRenderer","scalar":null}],"youtube.response.next.NextResult":[{"no":1,"name":"content","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null}],"youtube.response.player.AdPlacementRenderer":[{"no":4,"name":"params","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.player.PictureInPictureSupportedRenderer":[{"no":151635310,"name":"pictureInPictureAbility","kind":"message","repeat":false,"child":"youtube.response.player.PictureInPictureAbility","scalar":null}],"youtube.response.player.BackgroundSupportedRenderer":[{"no":64657230,"name":"backgroundAbility","kind":"message","repeat":false,"child":"youtube.response.player.BackgroundAbility","scalar":null}],"youtube.response.player.Tracking":[{"no":1,"name":"baseUrl","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.player.PlayerCaptionsTrackListRenderer":[{"no":1,"name":"captionTracks","kind":"message","repeat":true,"child":"youtube.response.player.CaptionTrack","scalar":null},{"no":2,"name":"audioTracks","kind":"message","repeat":true,"child":"youtube.response.player.AudioTrack","scalar":null},{"no":3,"name":"translationLanguages","kind":"message","repeat":true,"child":"youtube.response.player.TranslationLanguage","scalar":null},{"no":4,"name":"defaultAudioTrackIndex","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":6,"name":"defaultCaptionTrackIndex","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.player.AdSlot.Render":[],"youtube.response.browse.ItemSectionRenderer":[{"no":1,"name":"richItemContents","kind":"message","repeat":true,"child":"youtube.response.browse.RichItemContent","scalar":null}],"youtube.response.shorts.Command":[{"no":139608561,"name":"reelWatchEndpoint","kind":"message","repeat":false,"child":"youtube.response.shorts.ReelWatchEndpoint","scalar":null}],"youtube.response.guide.GuideSectionRenderer":[{"no":1,"name":"rendererItems","kind":"message","repeat":true,"child":"youtube.response.guide.RendererItem","scalar":null}],"youtube.response.setting.BackgroundPlayBackSettingRenderer":[{"no":1,"name":"name","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":2,"name":"backgroundPlayback","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":3,"name":"download","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":5,"name":"trackingParams","kind":"scalar","repeat":false,"child":null,"scalar":"12"},{"no":9,"name":"downloadQualitySelection","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":10,"name":"smartDownload","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":14,"name":"icon","kind":"message","repeat":false,"child":"youtube.response.setting.Icon","scalar":null}],"youtube.response.setting.SettingCategoryCollectionRenderer":[{"no":2,"name":"name","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":3,"name":"subSettings","kind":"message","repeat":true,"child":"youtube.response.setting.SubSetting","scalar":null},{"no":4,"name":"categoryId","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":5,"name":"icon","kind":"message","repeat":false,"child":"youtube.response.setting.Icon","scalar":null}],"youtube.response.config.GlobalConfigGroup":[{"no":6,"name":"coldConfigGroup","kind":"message","repeat":false,"child":"youtube.response.config.ColdConfigGroup","scalar":null},{"no":7,"name":"hotConfigGroup","kind":"message","repeat":false,"child":"youtube.response.config.HotConfigGroup","scalar":null},{"no":4,"name":"hot_hash_data","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":5,"name":"cold_hash_data","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.component.Param":[{"no":1,"name":"key","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":2,"name":"value","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.browse.BrowseTabSupportedRenderer":[{"no":58174010,"name":"tabRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.TabRenderer","scalar":null}],"youtube.response.browse.VideoRendererContent":[{"no":1,"name":"videoInfo","kind":"message","repeat":false,"child":"youtube.response.browse.VideoInfo","scalar":null},{"no":2,"name":"renderInfo","kind":"message","repeat":false,"child":"youtube.response.browse.RenderInfo","scalar":null}],"youtube.response.browse.SectionListSupportedRenderer":[{"no":50195462,"name":"itemSectionRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ItemSectionRenderer","scalar":null},{"no":51845067,"name":"shelfRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ShelfRenderer","scalar":null},{"no":221496734,"name":"musicDescriptionShelfRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.MusicDescriptionShelfRenderer","scalar":null}],"youtube.response.player.PictureInPictureAbility":[{"no":1,"name":"active","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":4,"name":"f4","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":6,"name":"f6","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":8,"name":"f8","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.player.BackgroundAbility":[{"no":1,"name":"active","kind":"scalar","repeat":false,"child":null,"scalar":"8"}],"youtube.response.player.CaptionTrack":[{"no":1,"name":"baseUrl","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":2,"name":"name","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":3,"name":"vssId","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":4,"name":"languageCode","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":5,"name":"kind","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":6,"name":"rtl","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":7,"name":"isTranslatable","kind":"scalar","repeat":false,"child":null,"scalar":"8"}],"youtube.response.player.AudioTrack":[{"no":2,"name":"captionTrackIndices","kind":"scalar","repeat":true,"child":null,"scalar":"5"},{"no":3,"name":"defaultCaptionTrackIndex","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":4,"name":"forcedCaptionTrackIndex","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":5,"name":"visibility","kind":"scalar","repeat":false,"child":null,"scalar":"5"},{"no":6,"name":"hasDefaultTrack","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":7,"name":"hasForcedTrack","kind":"scalar","repeat":false,"child":null,"scalar":"8"},{"no":8,"name":"audioTrackId","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":11,"name":"captionsInitialState","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.player.TranslationLanguage":[{"no":1,"name":"languageCode","kind":"scalar","repeat":false,"child":null,"scalar":"9"},{"no":2,"name":"languageName","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null}],"youtube.response.browse.RichItemContent":[{"no":153515154,"name":"videoWithContextRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ElementRenderer","scalar":null}],"youtube.response.shorts.ReelWatchEndpoint":[{"no":8,"name":"overlay","kind":"message","repeat":false,"child":"youtube.response.shorts.Overlay","scalar":null},{"no":16,"name":"adClientParams","kind":"message","repeat":false,"child":"youtube.response.shorts.AdClientParams","scalar":null}],"youtube.response.guide.RendererItem":[{"no":318370163,"name":"iconRender","kind":"message","repeat":false,"child":"youtube.response.guide.guideEntryRenderer","scalar":null},{"no":117501096,"name":"labelRender","kind":"message","repeat":false,"child":"youtube.response.guide.guideEntryRenderer","scalar":null}],"youtube.component.Label":[{"no":1,"name":"runs","kind":"message","repeat":true,"child":"youtube.component.Run","scalar":null}],"youtube.response.setting.Icon":[{"no":1,"name":"iconType","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.setting.SubSetting":[{"no":61331416,"name":"settingBooleanRenderer","kind":"message","repeat":false,"child":"youtube.response.setting.SettingBooleanRenderer","scalar":null}],"youtube.response.config.ColdConfigGroup":[],"youtube.response.config.HotConfigGroup":[{"no":138536474,"name":"mediaHotConfig","kind":"message","repeat":false,"child":"youtube.response.config.MediaHotConfig","scalar":null}],"youtube.response.browse.TabRenderer":[{"no":4,"name":"content","kind":"message","repeat":false,"child":"youtube.response.browse.Content","scalar":null}],"youtube.response.browse.VideoInfo":[{"no":168777401,"name":"videoContext","kind":"message","repeat":false,"child":"youtube.response.browse.VideoContext","scalar":null}],"youtube.response.browse.RenderInfo":[{"no":183314536,"name":"layoutRender","kind":"message","repeat":false,"child":"youtube.response.browse.LayoutRender","scalar":null}],"youtube.response.browse.ShelfRenderer":[{"no":5,"name":"richSectionContent","kind":"message","repeat":false,"child":"youtube.response.browse.RichSectionContent","scalar":null}],"youtube.response.browse.MusicDescriptionShelfRenderer":[{"no":3,"name":"description","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":10,"name":"footer","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null}],"youtube.response.shorts.Overlay":[{"no":139970731,"name":"reelPlayerOverlayRenderer","kind":"message","repeat":false,"child":"youtube.response.shorts.ReelPlayerOverlayRenderer","scalar":null}],"youtube.response.shorts.AdClientParams":[{"no":1,"name":"isAd","kind":"scalar","repeat":false,"child":null,"scalar":"8"}],"youtube.response.guide.guideEntryRenderer":[{"no":1,"name":"browseId","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.component.Run":[{"no":1,"name":"text","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.setting.SettingBooleanRenderer":[{"no":2,"name":"title","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":3,"name":"description","kind":"message","repeat":false,"child":"youtube.component.Label","scalar":null},{"no":5,"name":"enableServiceEndpoint","kind":"message","repeat":false,"child":"youtube.response.setting.ServiceEndpoint","scalar":null},{"no":6,"name":"disableServiceEndpoint","kind":"message","repeat":false,"child":"youtube.response.setting.ServiceEndpoint","scalar":null},{"no":15,"name":"itemId","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.config.MediaHotConfig":[{"no":146311580,"name":"onesieHotConfig","kind":"message","repeat":false,"child":"youtube.response.config.OnesieHotConfig","scalar":null}],"youtube.response.browse.VideoContext":[{"no":5,"name":"videoContent","kind":"message","repeat":false,"child":"youtube.response.browse.VideoContent","scalar":null}],"youtube.response.browse.LayoutRender":[{"no":1,"name":"eml","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.browse.RichSectionContent":[{"no":51431404,"name":"reelShelfRenderer","kind":"message","repeat":false,"child":"youtube.response.browse.ReelShelfRenderer","scalar":null}],"youtube.response.shorts.ReelPlayerOverlayRenderer":[{"no":12,"name":"style","kind":"scalar","repeat":false,"child":null,"scalar":"5"}],"youtube.response.setting.ServiceEndpoint":[{"no":81212182,"name":"setClientSettingEndpoint","kind":"message","repeat":false,"child":"youtube.response.setting.SetClientSettingEndpoint","scalar":null}],"youtube.response.config.OnesieHotConfig":[{"no":1,"name":"clientKey","kind":"scalar","repeat":false,"child":null,"scalar":"12"},{"no":2,"name":"encryptKey","kind":"scalar","repeat":false,"child":null,"scalar":"12"},{"no":3,"name":"keyExpiresInSeconds","kind":"scalar","repeat":false,"child":null,"scalar":"3"},{"no":30,"name":"useHotConfigToCreateOnesieRequest","kind":"scalar","repeat":false,"child":null,"scalar":"8"}],"youtube.response.browse.VideoContent":[{"no":465160965,"name":"timedLyricsRender","kind":"message","repeat":false,"child":"youtube.response.browse.TimedLyricsRender","scalar":null}],"youtube.response.browse.ReelShelfRenderer":[{"no":1,"name":"richItemContents","kind":"message","repeat":true,"child":"youtube.response.browse.RichItemContent","scalar":null}],"youtube.response.setting.SetClientSettingEndpoint":[{"no":1,"name":"settingData","kind":"message","repeat":false,"child":"youtube.response.setting.SettingData","scalar":null}],"youtube.response.browse.TimedLyricsRender":[{"no":4,"name":"timedLyricsContent","kind":"message","repeat":false,"child":"youtube.response.browse.TimedLyricsContent","scalar":null}],"youtube.response.setting.SettingData":[{"no":1,"name":"clientSettingEnum","kind":"message","repeat":false,"child":"youtube.response.setting.ClientSettingEnum","scalar":null},{"no":3,"name":"boolValue","kind":"scalar","repeat":false,"child":null,"scalar":"8"}],"youtube.response.browse.TimedLyricsContent":[{"no":1,"name":"runs","kind":"message","repeat":true,"child":"youtube.component.Run","scalar":null},{"no":2,"name":"footerLabel","kind":"scalar","repeat":false,"child":null,"scalar":"9"}],"youtube.response.setting.ClientSettingEnum":[{"no":1,"name":"item","kind":"scalar","repeat":false,"child":null,"scalar":"5"}]};
  var ROOTS={
    browse:"youtube.response.browse.Browse",
    next:"youtube.response.next.Next",
    player:"youtube.response.player.Player",
    search:"youtube.response.search.Search",
    reel_watch_sequence:"youtube.response.shorts.Shorts",
    guide:"youtube.response.guide.Guide",
    get_setting:"youtube.response.setting.Setting",
    get_watch:"youtube.response.watch.Watch",
    config:"youtube.response.config.Config",
    log_event:"youtube.response.config.Config"
  };
  function readVarint(bytes,state){
    var value=0,mul=1,safe=true;
    for(var i=0;i<10;i++){
      if(state.pos>=bytes.length)throw new Error("truncated varint");
      var b=bytes[state.pos++];
      if(safe){value+=(b&127)*mul;if(value>Number.MAX_SAFE_INTEGER)safe=false;mul*=128;}
      if(!(b&128))return safe?value:null;
    }
    throw new Error("invalid varint");
  }
  function parse(bytes){
    var out=[],s={pos:0};
    while(s.pos<bytes.length){
      var start=s.pos,tag=readVarint(bytes,s);if(tag===null)throw new Error("unsafe tag");var no=Math.floor(tag/8),wire=tag%8;
      if(!no)throw new Error("invalid field number");
      var f={no:no,wire:wire,raw:null,payload:null,value:null};
      if(wire===0)f.value=readVarint(bytes,s);
      else if(wire===1)s.pos+=8;
      else if(wire===2){var n=readVarint(bytes,s);if(n===null||n<0||s.pos+n>bytes.length)throw new Error("bad length");f.payload=bytes.subarray(s.pos,s.pos+n);s.pos+=n;}
      else if(wire===5)s.pos+=4;
      else throw new Error("unsupported wire type");
      if(s.pos>bytes.length)throw new Error("truncated field");
      f.raw=bytes.subarray(start,s.pos);out.push(f);
    }
    return out;
  }
  function encVarint(n){
    var out=[];n=Math.floor(n);
    if(n<0)throw new Error("negative varint");
    while(n>127){out.push((n%128)|128);n=Math.floor(n/128);}
    out.push(n);return new Uint8Array(out);
  }
  function concat(parts){
    var size=0;for(var i=0;i<parts.length;i++)size+=parts[i].length;
    var out=new Uint8Array(size),p=0;
    for(var j=0;j<parts.length;j++){out.set(parts[j],p);p+=parts[j].length;}
    return out;
  }
  function lenField(no,payload){return concat([encVarint(no*8+2),encVarint(payload.length),payload]);}
  function childPayload(bytes,fieldNo){
    if(!bytes)return null;
    var fields=parse(bytes);
    for(var i=0;i<fields.length;i++){
      if(fields[i].no===fieldNo&&fields[i].wire===2)return fields[i].payload;
    }
    return null;
  }
  function findVideoContent(card){
    var renderer=childPayload(card,153515154);
    if(!renderer)return null;
    var videoRenderer=childPayload(renderer,172660663);
    if(!videoRenderer)return null;
    var videoInfo=childPayload(videoRenderer,1);
    if(!videoInfo)return null;
    var videoContext=childPayload(videoInfo,168777401);
    if(!videoContext)return null;
    return childPayload(videoContext,5);
  }
  function hasPageadInVideoContent(videoContent){
    if(!videoContent)return false;
    var fields=parse(videoContent);
    for(var i=0;i<fields.length;i++){
      var f=fields[i];
      if(f.wire!==2||f.no===465160965||!f.payload)continue;
      var bytes=f.payload,limit=Math.min(bytes.length,524288);
      for(var p=0;p<=limit-6;p++){
        if(bytes[p]===112&&bytes[p+1]===97&&bytes[p+2]===103&&bytes[p+3]===101&&bytes[p+4]===97&&bytes[p+5]===100)return true;
      }
    }
    return false;
  }
  function isAdRichItem(card){
    try{
      return hasPageadInVideoContent(findVideoContent(card));
    }catch(e){
      return false;
    }
  }
  function hasReelAd(bytes,type,depth,path){
    if(depth>14)return false;
    var schema=SCHEMA[type];if(!schema)return false;
    var fields=parse(bytes);
    for(var i=0;i<fields.length;i++){
      var f=fields[i],def=null;
      for(var j=0;j<schema.length;j++)if(schema[j].no===f.no){def=schema[j];break;}
      if(!def)continue;
      if(def.name==="isAd"&&f.wire===0&&f.value===1&&path.indexOf("reelWatchEndpoint")!==-1)return true;
      if(def.kind==="message"&&def.child&&f.wire===2&&hasReelAd(f.payload,def.child,depth+1,path+"."+def.name))return true;
    }
    return false;
  }
  function transform(bytes,type,depth){
    if(depth>22)return {bytes:bytes,changed:false};
    var schema=SCHEMA[type];if(!schema)return {bytes:bytes,changed:false};
    var fields=parse(bytes),out=[],changed=false;
    for(var i=0;i<fields.length;i++){
      var f=fields[i],def=null;
      for(var j=0;j<schema.length;j++)if(schema[j].no===f.no){def=schema[j];break;}
      if(!def||def.kind!=="message"||!def.child||f.wire!==2){out.push(f.raw);continue;}
      if(def.name==="richItemContents"&&isAdRichItem(f.payload)){changed=true;continue;}
      if(def.name==="entries"&&type==="youtube.response.shorts.Shorts"&&hasReelAd(f.payload,def.child,0,"")){changed=true;continue;}
      var nested=transform(f.payload,def.child,depth+1);
      if(nested.changed){out.push(lenField(f.no,nested.bytes));changed=true;}
      else out.push(f.raw);
    }
    return {bytes:changed?concat(out):bytes,changed:changed};
  }
  var visitedJSONNodes=0;
  function cleanJSON(node,depth){
    if(!node||typeof node!=="object"||depth>18)return false;
    if(++visitedJSONNodes>50000)throw new Error("feed JSON node limit");
    var changed=false;
    var drop={adPlacements:1,adSlots:1,playerAds:1,displayAdRenderer:1,instreamVideoAdRenderer:1,adSlotRenderer:1,adBreakServiceRenderer:1,promotedVideoRenderer:1,compactPromotedVideoRenderer:1,promotedSparklesTextSearchRenderer:1};
    if(Array.isArray(node)){
      for(var i=node.length-1;i>=0;i--){
        var item=node[i],keys=item&&typeof item==="object"?Object.keys(item):[];
        var ad=keys.some(function(k){return Object.prototype.hasOwnProperty.call(drop,k);});
        if(ad){node.splice(i,1);changed=true;}else if(cleanJSON(item,depth+1))changed=true;
      }
      return changed;
    }
    Object.keys(node).forEach(function(k){
      if(Object.prototype.hasOwnProperty.call(drop,k)){delete node[k];changed=true;return;}
      var v=node[k];
      if(Array.isArray(v)){
        for(var i=v.length-1;i>=0;i--){
          var item=v[i],keys=item&&typeof item==="object"?Object.keys(item):[];
          if(keys.some(function(x){return Object.prototype.hasOwnProperty.call(drop,x);})){v.splice(i,1);changed=true;}
          else if(cleanJSON(item,depth+1))changed=true;
        }
      }else if(v&&typeof v==="object"&&cleanJSON(v,depth+1))changed=true;
    });
    return changed;
  }
  try{
    var raw=$response&&$response.body;
    if(typeof raw==="string"&&raw){
      if(raw.length>MAX_BYTES)return $done({});
      var json=JSON.parse(raw);
      visitedJSONNodes=0;
      return cleanJSON(json,0)?$done({body:JSON.stringify(json)}):$done({});
    }
    var buffer=$response&&$response.bodyBytes;
    if(!buffer)return $done({});
    var bytes=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);
    if(!bytes.length||bytes.length>MAX_BYTES)return $done({});
    var url=($request&&$request.url)||"",match=/youtubei\/v1\/(browse|next|search|reel\/reel_watch_sequence|guide|account\/get_setting|get_watch|config|log_event)/.exec(url);
    if(!match)return $done({});
    var key=match[1].indexOf("reel/")===0?"reel_watch_sequence":match[1].indexOf("account/")===0?"get_setting":match[1];
    var result=transform(bytes,ROOTS[key],0);
    return result.changed?$done({bodyBytes:result.bytes.buffer.slice(result.bytes.byteOffset,result.bytes.byteOffset+result.bytes.byteLength)}):$done({});
  }catch(e){
    console.log("YouTube feed protobuf passthrough: "+String(e));
    return $done({});
  }
})();