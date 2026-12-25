(() => {
  const url = ($request && $request.url) || "";
  const isSearchHandler = /^https?:\/\/m?api\.weibo\.c(?:n|om)\/2\/(?:search\/(?:finder|container_timeline|container_discover)|searchall|flowpage|page|statuses\/container_timeline_topicpage|comments\/mix_comments|statuses\/container_detail_comment|statuses\/container_detail_mix|statuses\/container_detail_forward)\?/.test(url);
  if (isSearchHandler) {
    (() => {
      let url = ($request && $request.url) || "";
      let body = $response.body;
      let resp_data;
      
      try {
        if (typeof body !== "string" || !body || body.length > 8 * 1024 * 1024) {
          $done({});
          return;
        }
        resp_data = JSON.parse(body);
        if (!resp_data || typeof resp_data !== "object" || Array.isArray(resp_data)) {
          $done({});
          return;
        }
      
        if (url.includes("/search/finder?")) {
      
          if (resp_data.channelInfo && Array.isArray(resp_data.channelInfo.channels)) {
            resp_data.channelInfo.channels = [];
          }
          if (resp_data.header?.data?.items) {
            resp_data.header.data.items = [];
          }
          if (resp_data.header?.insert_data) {
            delete resp_data.header.insert_data;
          }
        }
      
        if (url.includes("/search/container_timeline?") || url.includes("/search/container_discover?")) {
          processPayload(resp_data);
          if (Array.isArray(resp_data.channels)) {
            resp_data.channels = [];
          }
          if (resp_data.header?.data?.items) {
            resp_data.header.data.items = [];
          }
        }
      
        if (url.includes("/2/page?") && Array.isArray(resp_data.cards) &&
            resp_data.cards[0] && Array.isArray(resp_data.cards[0].card_group)) {
          resp_data.cards[0].card_group = resp_data.cards[0].card_group.filter(group => !group || group.promotion == null);
        }
      
        if (url.includes("/2/flowpage?")) {
      
          resp_data.pageHeader = {};
          if (Array.isArray(resp_data.items)) {
            for (let subItem of resp_data.items) {
              if (!subItem || typeof subItem !== "object") continue;
              if (subItem.itemId === "hotword") {
                if (Array.isArray(subItem.items)) {
                  subItem.items = subItem.items.filter(group => {
                    const data = group && group.data;
                    const itemid = data && typeof data.itemid === "string" ? data.itemid : "";
                    return !data || (data.promotion == null && !itemid.includes("c_type:51"));
                  });
                }
                break;
              } else if (Array.isArray(subItem.items)) {
                subItem.items = subItem.items.filter(group => {
                  const data = group && group.data;
                  const itemid = data && typeof data.itemid === "string" ? data.itemid : "";
                  return !data || (data.promotion == null && !itemid.includes("c_type:51") && !itemid.includes("region_data"));
                });
              }
            }
          }
        }
      
        if (url.includes("/statuses/container_timeline_topicpage?") && Array.isArray(resp_data.items)) {
          resp_data.items = resp_data.items.filter(item => !item || !item.data || item.data.mblogtypename !== "广告");
        }
      
        if (url.includes("/statuses/extend?")) {
          delete resp_data.head_cards;
          delete resp_data.top_cards;
          delete resp_data.extend_info;
          delete resp_data.trend;
          delete resp_data.semantic_brand_params;
          delete resp_data.ad_tag_nature;
          delete resp_data.title_source;
          delete resp_data.reward_info;
        }
        if (url.includes("/statuses/container_detail?")) {
          if (Array.isArray(resp_data.pageHeader?.data?.items)) {
            resp_data.pageHeader.data.items = resp_data.pageHeader.data.items.filter(item =>
              !item || (item.category !== 'card' && item.category !== "group" && item.category !== "wboxcard" && item.type !== 'share')
            );
          }
      
          if (resp_data.detailInfo?.extend?.follow_data) {
            delete resp_data.detailInfo.extend.follow_data;
          }
        }
      
        if (url.includes("/groups/allgroups/v2")) {
          if (Array.isArray(resp_data.pageDatas)) {
            removePageDataAds(resp_data.pageDatas);
            const page = resp_data.pageDatas.find(item => item && Array.isArray(item.categories));
            const category = page && page.categories[0];
            if (category && Array.isArray(category.pageDatas)) {
              delete category.pageDatas[0];
            }
          }
        }
      
        if (url.includes("/2/searchall?")) {
          if (Array.isArray(resp_data.items)) for (let i = 0; i < resp_data.items.length; i++) {
            const current = resp_data.items[i];
            if (!current || typeof current !== "object") continue;
            if (current.data?.mblogtypename === "广告" || current.data?.ad_state === 1) {
              resp_data.items[i] = {};
              continue;
            } else {
              deleteCommonAndSemanticBrandParams(resp_data.items[i]);
            }
      
            if (Array.isArray(current.items)) {
              for (let j = 0; j < current.items.length; j++) {
                const child = current.items[j];
                if (!child || typeof child !== "object") continue;
                if (child.data?.card_type === 22
                  || child.data?.ad_state === 1
                  || child.data?.content_auth_info?.content_auth_title === "广告") {
                  current.items[j] = {};
                } else {
                  deleteCommonAndSemanticBrandParams(child);
                }
              }
            }
          }
        }
      
        if (url.includes("/statuses/container_timeline_topic?")) {
          let foundFeed = false;
          const cardTypes = [19, 179];
          if (Array.isArray(resp_data.items)) for (let i = 0; i < resp_data.items.length; i++) {
            const item = resp_data.items[i];
            if (!item || typeof item !== "object") continue;
            if (item.data?.is_ad === 1 || item.data?.mblogtypename === "广告") {
              resp_data.items[i] = {};
              continue;
            }
      
            const category = item.category;
            const cardType = item.data?.card_type || "";
            if (cardTypes.includes(cardType)) {
              continue;
            }
      
            if (foundFeed && category !== "feed") {
              resp_data.items[i] = {};
            }
            if (category === "feed" || category === "card") {
              foundFeed = true;
              if (category === "card") {
                resp_data.items[i] = {};
              }
            }
            if (Array.isArray(item.items)) {
              for (let j = 0; j < item.items.length; j++) {
                const subItem = item.items[j];
                if (subItem && subItem.data?.card_type === 215) {
                  item.items[j] = {};
                }
              }
            }
          }
        }
      
        if (url.includes("/comments/mix_comments?")) {
          if (Array.isArray(resp_data.datas)) {
            resp_data.datas = resp_data.datas.filter(item => !item || item.adType !== "广告");
          }
        }
        if (url.includes("/statuses/container_detail_comment?") || url.includes("/statuses/container_detail_mix?")) {
          if (Array.isArray(resp_data.items)) {
            resp_data.items = resp_data.items.filter(item => !item || (item.type !== "trend" && !item.commentAdType));
          }
        }
      
        if (url.includes("/statuses/container_detail_forward?")) {
          if (Array.isArray(resp_data.items)) {
            resp_data.items = resp_data.items.filter(item => item && item.type === "forward");
          }
        }
      
      } catch (e) {
        $done({});
        return;
      }
      const cleaned = JSON.stringify(resp_data);
      $done(cleaned !== body ? {body: cleaned} : {});
      
      function processPayload(payload) {
        if (!payload) {
          return;
        }
      
        if (Array.isArray(payload.items)) {
          payload.items = [];
        }
      }
      
      function removePageDataAds(items) {
        if (!Array.isArray(items)) return;
        for (let i = items.length - 1; i >= 0; i--) {
          const item = items[i];
          if (!item || typeof item !== "object") continue;
          if (item.pageDataType === "homeExtend") {
            items.splice(i, 1);
          }
        }
      }
      
      function deleteCommonAndSemanticBrandParams(item) {
        if (!item || typeof item !== "object") return;
      
        if (item.data?.extend_info?.shopwindow_cards) {
          delete item.data.extend_info.shopwindow_cards
        }
        if (item.data?.extend_info?.ad_semantic_brand) {
          delete item.data.extend_info.ad_semantic_brand
        }
        if (item.data?.common_struct) {
          delete item.data.common_struct;
        }
        if (item.data?.semantic_brand_params) {
          delete item.data.semantic_brand_params;
        }
      }
      
    })();
  } else {
    (() => {
      const version = 'v20240515.1';
      
      const $ = new Env("微博去广告");
      let storeMainConfig = $.getdata('mainConfig');
      let storeItemMenusConfig = $.getdata('itemMenusConfig');
      
      let mainConfig = {
      	isDebug: false,
      
      	removeHomeVip: true,
      	removeHomeCreatorTask: true,
      	removeSearchWindow: true,
      
      	removeRelate: true,
      	removeGood: true,
      	removeFollow: true,
      	modifyMenus: true,
      	removeRelateItem: true,
      	removeRecommendItem: true,
      	removeRewardItem: false,
      
      	removeLiveMedia: true,
      	removeNextVideo: false,
      
      	removePinedTrending: true,
      
      	removeInterestFriendInTopic: false,
      	removeInterestTopic: false,
      	removeUnfollowTopic: true,
      	removeUnusedPart: true,
      	removeInterestUser: false,
      
      	removeLvZhou: false,
      
      	profileSkin1: null,
      	profileSkin2: null,
      	tabIconVersion: 0,
      	tabIconPath: ''
      };
      try {
      	if (storeMainConfig) {
      		const savedConfig = JSON.parse(storeMainConfig);
      		if (!savedConfig || typeof savedConfig !== 'object' || Array.isArray(savedConfig)) throw new Error('invalid mainConfig');
      		Object.assign(mainConfig, savedConfig);
      	}
      } catch (error) {
      }
      
      let itemMenusConfig = {
      	creator_task: false,
      	mblog_menus_custom: false,
      	mblog_menus_video_later: true,
      	mblog_menus_comment_manager: true,
      	mblog_menus_avatar_widget: false,
      	mblog_menus_card_bg: false,
      	mblog_menus_long_picture: true,
      	mblog_menus_delete: true,
      	mblog_menus_edit: true,
      	mblog_menus_edit_history: true,
      	mblog_menus_edit_video: true,
      	mblog_menus_sticking: true,
      	mblog_menus_open_reward: true,
      	mblog_menus_novelty: false,
      	mblog_menus_favorite: true,
      	mblog_menus_promote: true,
      	mblog_menus_modify_visible: true,
      	mblog_menus_copy_url: true,
      	mblog_menus_follow: true,
      	mblog_menus_video_feedback: true,
      	mblog_menus_shield: true,
      	mblog_menus_report: true,
      	mblog_menus_apeal: true,
      	mblog_menus_home: true
      };
      try {
      	if (storeItemMenusConfig) {
      		const savedConfig = JSON.parse(storeItemMenusConfig);
      		if (!savedConfig || typeof savedConfig !== 'object' || Array.isArray(savedConfig)) throw new Error('invalid itemMenusConfig');
      		Object.assign(itemMenusConfig, savedConfig);
      	}
      } catch (error) {
      }
      
      const modifyCardsUrls = ['/cardlist', 'video/community_tab', '/searchall'];
      const modifyStatusesUrls = ['statuses/friends/timeline', 'statuses/unread_friends_timeline', 'statuses/unread_hot_timeline', 'groups/timeline'];
      
      const otherUrls = {
      	'/profile/me': 'removeHome',
      	'/statuses/extend': 'itemExtendHandler',
      	'/video/remind_info': 'removeVideoRemind',
      	'/checkin/show': 'removeCheckin',
      	'/live/media_homelist': 'removeMediaHomelist',
      	'/comments/build_comments': 'removeComments',
      	'/container/get_item': 'containerHandler',
      	'/profile/container_timeline': 'userHandler',
      	'/video/tiny_stream_video_list': 'nextVideoHandler',
      	'/2/statuses/video_mixtimeline': 'nextVideoHandler',
      	'/!/client/light_skin': 'tabSkinHandler',
      	'/littleskin/preview': 'skinPreviewHandler',
      	'/search/finder': 'removeSearchMain',
      	'/search/container_timeline': 'removeSearch',
      	'/search/container_discover': 'removeSearch',
      	'/2/messageflow': 'removeMsgAd',
      	'/2/page?': 'removePage',
      	'/statuses/container_timeline_topic?': 'topicHandler',
      	'/statuses/container_timeline?': 'removeMain',
      	'/statuses/container_timeline_unread': 'removeMain',
      	'/statuses/container_timeline_hot?': 'removeMain',
      	'/statuses/repost_timeline': 'removeRepost',
      }
      
      const handlerMap = {
      	removeHome: removeHome,
      	removeCards: removeCards,
      	removeTimeLine: removeTimeLine,
      	itemExtendHandler: itemExtendHandler,
      	removeVideoRemind: removeVideoRemind,
      	removeCheckin: removeCheckin,
      	removeMediaHomelist: removeMediaHomelist,
      	removeComments: removeComments,
      	containerHandler: containerHandler,
      	userHandler: userHandler,
      	nextVideoHandler: nextVideoHandler,
      	tabSkinHandler: tabSkinHandler,
      	skinPreviewHandler: skinPreviewHandler,
      	removeSearchMain: removeSearchMain,
      	removeSearch: removeSearch,
      	removeMsgAd: removeMsgAd,
      	removePage: removePage,
      	topicHandler: topicHandler,
      	removeMain: removeMain,
      	removeRepost: removeRepost
      };
      
      let url = ($request && $request.url) || "";
      let body = $response && $response.body;
      if (typeof body !== "string" || !body || body.length > 8 * 1024 * 1024) {
      	$.done({});
      } else {
      	const method = getModifyMethod(url);
      	if (!method || !handlerMap[method]) {
      		$.done({});
      	} else {
      		try {
      			log("匹配方法：" + method);
      			const data = JSON.parse(body);
      			if (!data || typeof data !== "object" || Array.isArray(data)) {
      				$.done({});
      			} else {
      				handlerMap[method](data);
      				const cleaned = JSON.stringify(data);
      				if (typeof cleaned === "string" && cleaned.length <= 8 * 1024 * 1024) {
      					$.done(cleaned !== body ? {body: cleaned} : {});
      				} else {
      					$.done({});
      				}
      			}
      		} catch (error) {
      			$.done({});
      		}
      	}
      }
      
      function getModifyMethod(url) {
      	for (const s of modifyCardsUrls) {
      		if (url.indexOf(s) > -1) {
      			return 'removeCards';
      		}
      	}
      	for (const s of modifyStatusesUrls) {
      		if (url.indexOf(s) > -1) {
      			return 'removeTimeLine';
      		}
      	}
      
      	const urlPath = url.split('?')[0];
      	const path = Object.keys(otherUrls).find(path => urlPath.endsWith(path.replace(/\?$/, '')));
      	if (path) {
      		return otherUrls[path];
      	}
      	return null;
      }
      
      function isAd(data) {
      	if (!data) {
      		return false;
      	}
      	if (typeof data.mblogtypename === 'string' &&
      		(data.mblogtypename.includes('广告') || data.mblogtypename.includes('热推'))) {
      		return true;
      	}
      	if (data.ad_state === 1 || data.is_ad === 1 || data.is_ad === true) {
      		return true;
      	}
      	if (data.promotion?.type === 'ad' || data.promotion?.is_ad === 1) {
      		return true;
      	}
      	if (data.ad_tag === 1 || data.ad_tag === true) {
      		return true;
      	}
      	if (typeof data.content_auth_info?.content_auth_title === 'string' &&
      		data.content_auth_info.content_auth_title.includes('广告')) {
      		return true;
      	}
      	if (data.ads_material_info?.is_ads === true || data.ads_material_info?.is_ads === 1) {
      		return true;
      	}
      	if (data.page_info?.actionlog?.source === 'ad') {
      		return true;
      	}
      	return false;
      }
      
      function checkJunkTopic(item) {
      	if (!item || typeof item !== 'object' || item.category !== 'group') {
      		return false;
      	}
      	try {
      		if(['super_topic_recommend_card', 'recommend_video_card'].indexOf(item.trend_name) > -1) {
      			return true;
      		}
      	} catch (error) {
      	}
      	return false;
      }
      
      function removeRepost(data) {
      	if (Array.isArray(data.reposts)) {
      		let newItems = [];
      		for (let item of data.reposts) {
      			if (!isAd(item)) {
      				newItems.push(item);
      			}
      		}
      		data.reposts = newItems;
      	}
      
      	if (Array.isArray(data.hot_reposts)) {
      		let newItems = [];
      		for (let item of data.hot_reposts) {
      			if (!isAd(item)) {
      				newItems.push(item);
      			}
      		}
      		data.hot_reposts = newItems;
      	}
      	log('removeRepost success');
      	return data;
      }
      
      function removeMain(data) {
        if (!Array.isArray(data.items)) {
          return data;
        }
        let newItems = [];
        for (let item of data.items) {
          if (!item || typeof item !== 'object') {
            newItems.push(item);
            continue;
          }
          if (checkJunkTopic(item)) {
            continue;
          }
      
          const src = item.data ?? item.status;
      
          if (isAd(src)) {
            continue;
          }
      
          if (src?.extend_info?.shopwindow_cards) {
            delete src.extend_info.shopwindow_cards;
          }
          if (src?.extend_info?.ad_semantic_brand) {
            delete src.extend_info.ad_semantic_brand;
          }
          if (src?.semantic_brand_params) {
            delete src.semantic_brand_params;
          }
          if (src?.common_struct) {
            delete src.common_struct;
          }
          newItems.push(item);
        }
        data.items = newItems;
        log('removeMain success');
        return data;
      }
      
      function topicHandler(data) {
      	log('topicHandler start');
      	const items = data.items;
      	if (!Array.isArray(items)) return data;
      	if (!mainConfig.removeUnfollowTopic && !mainConfig.removeUnusedPart) return data;
      	log('topicHandler process');
      	let newItems = [];
      	for (let c of items) {
      		if (!c || typeof c !== 'object') {
      			newItems.push(c);
      			continue;
      		}
      		let addFlag = true;
      		let category = c.category;
      		if (category === 'feed') {
      			if (!mainConfig.removeUnfollowTopic) {
      				continue;
      			}
      			let btns = c?.data?.buttons;
      			if (btns && btns.length > 0 && btns[0].type === 'follow') {
      				addFlag = false;
      			}
      		} else {
      			if (!mainConfig.removeUnusedPart) {
      				continue;
      			}
      
      			if (category === 'group') {
      				const cc = c.header?.title?.content;
      				if (cc && cc.indexOf('空降发帖') > -1) {
      					addFlag = false;
      					continue;
      				}
      				let subItems = c.items;
      				if (!subItems) {
      					continue;
      				}
      				let newSubItems = [];
      				for (let sub of subItems) {
      					let anchorId = sub?.itemExt?.anchorId;
      					if (!anchorId || ['sg_bottom_tab_search_input', 'multi_feed_entrance', 'bottom_mix_activity', 'cats_top_content', 'chaohua_home_readpost_samecity_title', 'chaohua_discovery_banner_1', 'chaohua_home_readpost_samecity_content'].indexOf(anchorId) === -1) {
      						newSubItems.push(sub);
      					}
      				}
      				c.items = newSubItems;
      			} else if (category === 'card') {
      				let cData = c.data
      				if (cData?.top?.title === '正在活跃') {
      					addFlag = false;
      				} else if (cData?.card_type === 200 && cData.group) {
      					addFlag = false;
      				} else if (typeof cData?.itemid === 'string' && cData.itemid.includes('infeed_may_interest_in')) {
      					addFlag = false;
      				}
      			}
      		}
      		if (addFlag) {
      			newItems.push(c);
      		}
      	}
      	data.items = newItems;
      	log('topicHandler success');
      	return data;
      }
      
      function removeSearchMain(data) {
      	let channels = data?.channelInfo?.channels;
      	if (!Array.isArray(channels)) {
      		return data;
      	}
      	for (let channel of channels) {
      		let payload = channel?.payload;
      		if (!payload) {
      			continue;
      		}
      		removeSearch(payload)
      	}
      	log('remove_search main success');
      	return data;
      }
      
      function checkSearchWindow(item) {
      	if (!mainConfig.removeSearchWindow) return false;
      	if (item.category !== 'card') return false;
      	return item.data?.itemid === 'finder_window' || item.data?.itemid === 'more_frame';
      }
      
      function removeSearch(data) {
      	if (!Array.isArray(data?.items)) {
      		return data;
      	}
      	let newItems = [];
      	for (let item of data.items) {
      		if (!item || typeof item !== 'object') {
      			newItems.push(item);
      			continue;
      		}
      		if (item.category === 'feed') {
      			if (!isAd(item.data)) {
      				newItems.push(item);
      			}
      		} else {
      			if (!checkSearchWindow(item)) {
      				newItems.push(item);
      			}
      		}
      	}
      	data.items = newItems;
      	log('remove_search success');
      	return data;
      }
      
      function removeMsgAd(data) {
      	if (!data.messages) {
      		return;
      	}
      	let newMsgs = [];
      	for (let msg of data.messages) {
      		if (msg.msg_card?.ad_tag) {
      			continue;
      		}
      		newMsgs.push(msg)
      	}
      	data.messages = newMsgs;
      	return data;
      }
      
      function removePage(data) {
      	removeCards(data);
      
      	if (mainConfig.removePinedTrending && Array.isArray(data.cards) && data.cards.length > 0) {
      		const firstGroup = data.cards[0]?.card_group;
      		if (Array.isArray(firstGroup)) {
      			data.cards[0].card_group = firstGroup.filter(c => !(typeof c?.itemid === 'string' && c.itemid.includes("t:51")));
      		}
      	}
      
      	return data;
      }
      
      function removeCards(data) {
      	if (!data || !Array.isArray(data.cards)) {
      		return data;
      	}
      	let newCards = [];
      	for (const card of data.cards) {
      		if (!card || typeof card !== 'object') {
      			newCards.push(card);
      			continue;
      		}
      		const cardGroup = card.card_group;
      		if (Array.isArray(cardGroup) && cardGroup.length > 0) {
      			card.card_group = cardGroup.filter(group => !group || group.card_type !== 118);
      			newCards.push(card);
      		} else {
      			const cardType = card.card_type;
      			if ([9, 165].indexOf(cardType) > -1) {
      				if (!isAd(card.mblog)) {
      					newCards.push(card);
      				}
      			} else {
      				newCards.push(card);
      			}
      		}
      	}
      	data.cards = newCards;
      	return data;
      }
      
      function lvZhouHandler(data) {
      	if (!mainConfig.removeLvZhou) return;
      	if (!data) return;
      	let struct = data.common_struct;
      	if (!struct) return;
      	let newStruct = [];
      	for (const s of struct) {
      		if (s.name !== '绿洲') {
      			newStruct.push(s);
      		}
      	}
      	data.common_struct = newStruct;
      }
      
      function isBlock(data) {
      	let blockIds = mainConfig.blockIds || [];
      	if (blockIds.length === 0) {
      		return false;
      	}
      	let uid = data?.user?.id;
      	if (uid === undefined || uid === null) return false;
      	for (const blockId of blockIds) {
      		if (blockId === uid) {
      			return true;
      		}
      	}
      	return false;
      }
      
      function removeTimeLine(data) {
      	if (!data || typeof data !== 'object') return data;
      	for (const s of ["ad", "advertises", "trends"]) {
      		if (data[s]) {
      			delete data[s];
      		}
      	}
      	if (!Array.isArray(data.statuses)) {
      		return data;
      	}
      	let newStatuses = [];
      	for (const s of data.statuses) {
      		if (!isAd(s)) {
      			lvZhouHandler(s);
      			if (!isBlock(s)) {
      				newStatuses.push(s);
      			}
      		}
      	}
      	data.statuses = newStatuses;
      }
      
      function removeHomeVip(data) {
      	if (!data.header) {
      		return data;
      	}
      
      	if (data.header.vipView) {
      		data.header.vipView = null;
      	}
      	return data;
      }
      
      function removeVideoRemind(data) {
      	data.bubble_dismiss_time = 0;
      	data.exist_remind = false;
      	data.image_dismiss_time = 0;
      	data.image = '';
      	data.tag_image_english = '';
      	data.tag_image_english_dark = '';
      	data.tag_image_normal = '';
      	data.tag_image_normal_dark = '';
      }
      
      function itemExtendHandler(data) {
      	if (mainConfig.removeRelate || mainConfig.removeGood) {
      		if (data.trend?.titles) {
      			let title = data.trend.titles.title;
      			if (mainConfig.removeRelate && title === '相关推荐') {
      				delete data.trend;
      			} else if (mainConfig.removeGood && title === '博主好物种草') {
      				delete data.trend;
      			}
      		}
      	}
      	if (mainConfig.removeFollow) {
      		if (data.follow_data) {
      			data.follow_data = null;
      		}
      	}
      
      	if (mainConfig.removeRewardItem) {
      		if (data.reward_info) {
      			data.reward_info = null;
      		}
      	}
      
      	if (data.page_alerts) {
      		data.page_alerts = null;
      	}
      
      	try {
      		let picUrl = data.trend.extra_struct.extBtnInfo.btn_picurl;
      		if (picUrl.indexOf('timeline_icon_ad_delete') > -1) {
      			delete data.trend;
      		}
      	} catch (error) {
      
      	}
      
      	if (mainConfig.modifyMenus && data.custom_action_list) {
      		let newActions = [];
      		for (const item of data.custom_action_list) {
      			let _t = item.type;
      			let add = itemMenusConfig[_t]
      			if (add === undefined) {
      				newActions.push(item);
      			} else if (_t === 'mblog_menus_copy_url') {
      				newActions.unshift(item);
      			} else if (add) {
      				newActions.push(item);
      			}
      		}
      		data.custom_action_list = newActions;
      	}
      }
      
      function updateFollowOrder(item) {
      	try {
      		for (let d of item.items) {
      			if (d.itemId === 'mainnums_friends') {
      				let s = d.click.modules[0].scheme;
      				d.click.modules[0].scheme = s.replace('231093_-_selfrecomm', '231093_-_selffollowed');
      				log('updateFollowOrder success');
      				return;
      			}
      		}
      	} catch (error) {
      	}
      }
      
      function updateProfileSkin(item, k) {
      	try {
      		let profileSkin = mainConfig[k];
      		if (!profileSkin) {
      			return;
      		}
      		let i = 0;
      		for (let d of item.items) {
      			if (!d.image) {
      				continue;
      			}
      			try {
      				dm = d.image.style.darkMode
      				if (dm !== 'alpha') {
      					d.image.style.darkMode = 'alpha'
      				}
      				d.image.iconUrl = profileSkin[i++];
      				if (d.dot) {
      					d.dot = [];
      				}
      			} catch (error) {
      
      			}
      		}
      		log('updateProfileSkin success');
      	} catch (error) {
      	}
      }
      
      function removeMoreFunctions(node) {
        if (Array.isArray(node)) {
          return node
            .filter(value => {
              if (!value || typeof value !== 'object') return true;
              const text = [
                value.title?.content, value.title, value.name, value.text,
                value.label, value.desc, value.sub_title?.content
              ].filter(v => typeof v === 'string').join(' ');
              return !/更多功能/.test(text);
            })
            .map(removeMoreFunctions);
        }
        if (node && typeof node === 'object') {
          for (const key of Object.keys(node)) {
            const value = node[key];
            if (value && typeof value === 'object') {
              node[key] = removeMoreFunctions(value);
            } else if (typeof value === 'string' && /更多功能/.test(value) &&
                       ['title', 'name', 'text', 'label'].includes(key)) {
              delete node[key];
            }
          }
        }
        return node;
      }
      
      function isProfilePromoNode(node) {
      	if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
      
      	const identifiers = [
      		node.itemId, node.itemid, node.module_id, node.card_id, node.biz_type,
      		node.type, node.card_type
      	].filter(value => typeof value === 'string' || typeof value === 'number')
      	 .map(value => String(value).toLowerCase());
      
      	if (identifiers.some(value =>
      		/(^|[_:\-])(ad|ads|advert|advertise|advertisement|promotion|promote|vip|creator|task|activity|redpacket|hongbao|welfare|shop|mall|live|service|recommend)([_:\-]|$)/i.test(value)
      	)) return true;
      
      	const fields = [
      		node.title?.content, node.title, node.name, node.text, node.label,
      		node.desc, node.sub_title?.content, node.subtitle, node.button?.text
      	];
      	const text = fields.filter(value => typeof value === 'string').join(' ');
      	if (!text) return false;
      
      	return /广告|推广|营销|会员|创作者|任务中心|每日任务|签到领|活动中心|热门活动|福利|红包|领现金|赚金币|直播推荐|热门直播|商品推荐|好物推荐|精选服务|更多功能|推荐服务|应用推荐|游戏中心|商城|开通会员|立即开通|限时特惠|品牌专区|商业推广|广告位/i.test(text);
      }
      
      function pruneProfilePromotions(node) {
      	if (!node || typeof node !== 'object') return false;
      	let changed = false;
      
      	if (Array.isArray(node)) {
      		for (let i = node.length - 1; i >= 0; i--) {
      			const item = node[i];
      			if (isProfilePromoNode(item)) {
      				node.splice(i, 1);
      				changed = true;
      			} else if (item && typeof item === 'object') {
      				changed = pruneProfilePromotions(item) || changed;
      			}
      		}
      		return changed;
      	}
      
      	for (const key of Object.keys(node)) {
      		const value = node[key];
      		if (Array.isArray(value)) {
      			changed = pruneProfilePromotions(value) || changed;
      		} else if (value && typeof value === 'object') {
      			changed = pruneProfilePromotions(value) || changed;
      		}
      	}
      	return changed;
      }
      
      function removeHome(data) {
      	if (!Array.isArray(data?.items)) return data;
      
      	const keptItems = [];
      	for (const item of data.items) {
      		if (!item || typeof item !== 'object') continue;
      
      		if (item.itemId === 'profileme_mine') {
      			removeHomeVip(item);
      			removeMoreFunctions(item);
      			pruneProfilePromotions(item);
      			updateFollowOrder(item);
      			keptItems.push(item);
      		} else if (item.itemId === '100505_-_top8') {
      			updateProfileSkin(item, 'profileSkin1');
      			pruneProfilePromotions(item);
      			keptItems.push(item);
      		}
      	}
      
      	data.items = keptItems;
      	return data;
      }
      function removeCheckin(data) {
      	log('remove tab1签到');
      	data.show = 0;
      }
      
      function removeMediaHomelist(data) {
      	if (mainConfig.removeLiveMedia) {
      		log('remove 首页直播');
      		data.data = {};
      	}
      }
      
      function removeComments(data) {
      	if (!data || !Array.isArray(data.datas)) return;
      	let delType = ['广告'];
      	if (mainConfig.removeRelateItem) delType.push('相关内容', '相关评论');
      	if (mainConfig.removeRecommendItem) delType.push(...['推荐', '热推']);
      
      	let items = data.datas || [];
      	if (items.length === 0) return;
      	let newItems = [];
      	for (const item of items) {
      		if (!item || typeof item !== 'object') {
      			newItems.push(item);
      			continue;
      		}
      		if (isAd(item.data)) {
      			continue;
      		}
      		if (item.data?.user) {
      			if (["超话社区", "微博开新年", "微博热搜", "微博视频"].includes(item.data.user.name)) {
      				continue;
      			}
      		}
      
      		if (item.type === 6 || item.type === 15) {
      			continue;
      		}
      		let adType = item.adType || '';
      		if (delType.indexOf(adType) === -1) {
      			newItems.push(item);
      		}
      	}
      	log('remove 评论区相关和推荐内容');
      	data.datas = newItems;
      }
      
      function containerHandler(data) {
      	if (mainConfig.removeInterestFriendInTopic) {
      		if (data.card_type_name === '超话里的好友') {
      			log('remove 超话里的好友');
      			data.card_group = [];
      		}
      	}
      	if (mainConfig.removeInterestTopic && data.itemid) {
      		if (data.itemid.indexOf('infeed_may_interest_in') > -1) {
      			log('remove 感兴趣的超话');
      			data.card_group = [];
      		} else if (data.itemid.indexOf('infeed_friends_recommend') > -1) {
      			log('remove 超话好友关注');
      			data.card_group = [];
      		}
      	}
      }
      
      function userHandler(data) {
      	data = removeMain(data);
      	if (!mainConfig.removeInterestUser) {
      		return data;
      	}
      
      	if (!data.items) {
      		return data;
      	}
      	let newItems = [];
      	for (let item of data.items) {
      		let isAdd = true;
      		if (item.category === 'group') {
      			try {
      				if (item.items[0]['data']['desc'] === '可能感兴趣的人') {
      					isAdd = false;
      				}
      			} catch (error) {
      			}
      		}
      		if (isAdd) {
      			newItems.push(item);
      		}
      	}
      	data.items = newItems;
      	log('removeMain sub success');
      	return data;
      }
      
      function nextVideoHandler(data) {
      	if (mainConfig.removeNextVideo) {
      		data.statuses = [];
      		data.tab_list = [];
      	}
      }
      
      function tabSkinHandler(data) {
      	try {
      		let iconVersion = mainConfig.tabIconVersion;
      		data['data']['canUse'] = 1
      		if (!iconVersion || !mainConfig.tabIconPath) return;
      		if (iconVersion < 100) return;
      
      		let skinList = data['data']['list']
      		for (let skin of skinList) {
      
      			skin['version'] = iconVersion;
      			skin['downloadlink'] = mainConfig.tabIconPath;
      		}
      		log('tabSkinHandler success')
      	} catch (error) {
      		log('tabSkinHandler fail')
      	}
      }
      
      function skinPreviewHandler(data) {
      	data['data']['skin_info']['status'] = 1
      }
      
      function log(data) {
      	if (mainConfig.isDebug) {
      	}
      }
      
      function Env(name) {
        return {
          getdata: function (key) {
            try { return $prefs.valueForKey(key) || ""; } catch (_) { return ""; }
          },
          done: function (value) {
            $done(value || {});
          }
        };
      }
      
    })();
  }
})();
