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

	removeLiveMedia: false,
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
	console.log('微博主脚本：主配置读取失败，使用默认配置');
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
	console.log('微博主脚本：菜单配置读取失败，使用默认配置');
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
if (!body) {
	$.done({});
} else {
	const method = getModifyMethod(url);
	if (!method || !handlerMap[method]) {
		$.done({});
	} else {
		try {
			log("匹配方法：" + method);
			const data = JSON.parse(body);
			handlerMap[method](data);
			$.done({body: JSON.stringify(data)});
		} catch (error) {
			console.log("微博主脚本：响应处理失败，保留原始内容：" + error.message);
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

function isLiveRecommendation(item) {
  if (!item || typeof item !== 'object') return false;
  const category = item.category || '';
  if (category !== 'card' && category !== 'group') return false;
  let raw = '';
  try { raw = JSON.stringify(item); } catch (e) { return false; }
  return raw.includes('直播推荐') || raw.includes('热门直播推荐');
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
    if (checkJunkTopic(item) || isLiveRecommendation(item)) {
      continue;
    }

    const src = item.data ?? item.status;

    if (isAd(src)) {
      continue;
    }

    if (src && typeof src === 'object' && src.pic_infos && typeof src.pic_infos === 'object') {
      for (let key in src.pic_infos) {
        const picture = src.pic_infos[key];
        const originalUrl = picture?.original?.url;
        if (typeof originalUrl !== 'string') continue;
        const highUrl = originalUrl.replace("orh1080", "oslarge");
        for (const size of ['largest', 'thumbnail', 'large', 'middleplus', 'mw2000', 'bmiddle']) {
          if (picture[size] && typeof picture[size] === 'object') {
            picture[size].url = highUrl;
          }
        }
      }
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
		console.log('updateFollowOrder fail');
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
		console.log('updateProfileSkin fail');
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

function isProfileAdNode(node) {
	if (!node || typeof node !== 'object' || Array.isArray(node)) return false;

	if (isAd(node) || node.adType === '广告' || node.ad_type === '广告') return true;

	const identifiers = [node.itemId, node.itemid, node.module_id, node.card_id, node.biz_type];
	for (const value of identifiers) {
		if (typeof value === 'string' &&
			/(^|[_:\\-])(ad|ads|advert|advertise|advertisement|promotion)([_:\\-]|$)/i.test(value)) {
			return true;
		}
	}

	return false;
}

function removeProfileAds(node) {
	if (!node || typeof node !== 'object') return false;
	let changed = false;

	if (Array.isArray(node)) {
		for (let i = node.length - 1; i >= 0; i--) {
			const item = node[i];
			if (isProfileAdNode(item)) {
				node.splice(i, 1);
				changed = true;
			} else if (item && typeof item === 'object') {
				changed = removeProfileAds(item) || changed;
			}
		}
		return changed;
	}

	for (const key of Object.keys(node)) {
		const value = node[key];
		if (Array.isArray(value)) {
			changed = removeProfileAds(value) || changed;
		} else if (value && typeof value === 'object') {
			changed = removeProfileAds(value) || changed;
		}
	}
	return changed;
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
		console.log('nextVideoHandler');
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
		console.log(data);
	}
}

function Env(t,e){class s{constructor(t){this.env=t}send(t,e="GET"){t="string"==typeof t?{url:t}:t;let s=this.get;"POST"===e&&(s=this.post);const i=new Promise(((e,i)=>{s.call(this,t,((t,s,o)=>{t?i(t):e(s)}))}));return t.timeout?((t,e=1e3)=>Promise.race([t,new Promise(((t,s)=>{setTimeout((()=>{s(new Error("请求超时"))}),e)}))]))(i,t.timeout):i}get(t){return this.send.call(this.env,t)}post(t){return this.send.call(this.env,t,"POST")}}return new class{constructor(t,e){this.logLevels={debug:0,info:1,warn:2,error:3},this.logLevelPrefixs={debug:"[DEBUG] ",info:"[INFO] ",warn:"[WARN] ",error:"[ERROR] "},this.logLevel="info",this.name=t,this.http=new s(this),this.data=null,this.dataFile="box.dat",this.logs=[],this.isMute=!1,this.isNeedRewrite=!1,this.logSeparator="\n",this.encoding="utf-8",this.startTime=(new Date).getTime(),Object.assign(this,e),this.log("",`🔔${this.name}, 开始!`)}getEnv(){return"undefined"!=typeof $environment&&$environment["surge-version"]?"Surge":"undefined"!=typeof $environment&&$environment["stash-version"]?"Stash":"undefined"!=typeof module&&module.exports?"Node.js":"undefined"!=typeof $task?"Quantumult X":"undefined"!=typeof $loon?"Loon":"undefined"!=typeof $rocket?"Shadowrocket":void 0}isNode(){return"Node.js"===this.getEnv()}isQuanX(){return"Quantumult X"===this.getEnv()}isSurge(){return"Surge"===this.getEnv()}isLoon(){return"Loon"===this.getEnv()}isShadowrocket(){return"Shadowrocket"===this.getEnv()}isStash(){return"Stash"===this.getEnv()}toObj(t,e=null){try{return JSON.parse(t)}catch{return e}}toStr(t,e=null,...s){try{return JSON.stringify(t,...s)}catch{return e}}getjson(t,e){let s=e;if(this.getdata(t))try{s=JSON.parse(this.getdata(t))}catch{}return s}setjson(t,e){try{return this.setdata(JSON.stringify(t),e)}catch{return!1}}getScript(t){return new Promise((e=>{this.get({url:t},((t,s,i)=>e(i)))}))}runScript(t,e){return new Promise((s=>{let i=this.getdata("@chavy_boxjs_userCfgs.httpapi");i=i?i.replace(/\n/g,"").trim():i;let o=this.getdata("@chavy_boxjs_userCfgs.httpapi_timeout");o=o?1*o:20,o=e&&e.timeout?e.timeout:o;const[r,a]=i.split("@"),n={url:`http://${a}/v1/scripting/evaluate`,body:{script_text:t,mock_type:"cron",timeout:o},headers:{"X-Key":r,Accept:"*/*"},policy:"DIRECT",timeout:o};this.post(n,((t,e,i)=>s(i)))})).catch((t=>this.logErr(t)))}loaddata(){if(!this.isNode())return{};{this.fs=this.fs?this.fs:require("fs"),this.path=this.path?this.path:require("path");const t=this.path.resolve(this.dataFile),e=this.path.resolve(process.cwd(),this.dataFile),s=this.fs.existsSync(t),i=!s&&this.fs.existsSync(e);if(!s&&!i)return{};{const i=s?t:e;try{return JSON.parse(this.fs.readFileSync(i))}catch(t){return{}}}}}writedata(){if(this.isNode()){this.fs=this.fs?this.fs:require("fs"),this.path=this.path?this.path:require("path");const t=this.path.resolve(this.dataFile),e=this.path.resolve(process.cwd(),this.dataFile),s=this.fs.existsSync(t),i=!s&&this.fs.existsSync(e),o=JSON.stringify(this.data);s?this.fs.writeFileSync(t,o):i?this.fs.writeFileSync(e,o):this.fs.writeFileSync(t,o)}}lodash_get(t,e,s){const i=e.replace(/\[(\d+)\]/g,".$1").split(".");let o=t;for(const t of i)if(o=Object(o)[t],void 0===o)return s;return o}lodash_set(t,e,s){return Object(t)!==t||(Array.isArray(e)||(e=e.toString().match(/[^.[\]]+/g)||[]),e.slice(0,-1).reduce(((t,s,i)=>Object(t[s])===t[s]?t[s]:t[s]=Math.abs(e[i+1])>>0==+e[i+1]?[]:{}),t)[e[e.length-1]]=s),t}getdata(t){let e=this.getval(t);if(/^@/.test(t)){const[,s,i]=/^@(.*?)\.(.*?)$/.exec(t),o=s?this.getval(s):"";if(o)try{const t=JSON.parse(o);e=t?this.lodash_get(t,i,""):e}catch(t){e=""}}return e}setdata(t,e){let s=!1;if(/^@/.test(e)){const[,i,o]=/^@(.*?)\.(.*?)$/.exec(e),r=this.getval(i),a=i?"null"===r?null:r||"{}":"{}";try{const e=JSON.parse(a);this.lodash_set(e,o,t),s=this.setval(JSON.stringify(e),i)}catch(e){const r={};this.lodash_set(r,o,t),s=this.setval(JSON.stringify(r),i)}}else s=this.setval(t,e);return s}getval(t){switch(this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":return $persistentStore.read(t);case"Quantumult X":return $prefs.valueForKey(t);case"Node.js":return this.data=this.loaddata(),this.data[t];default:return this.data&&this.data[t]||null}}setval(t,e){switch(this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":return $persistentStore.write(t,e);case"Quantumult X":return $prefs.setValueForKey(t,e);case"Node.js":return this.data=this.loaddata(),this.data[e]=t,this.writedata(),!0;default:return this.data&&this.data[e]||null}}initGotEnv(t){this.got=this.got?this.got:require("got"),this.cktough=this.cktough?this.cktough:require("tough-cookie"),this.ckjar=this.ckjar?this.ckjar:new this.cktough.CookieJar,t&&(t.headers=t.headers?t.headers:{},t&&(t.headers=t.headers?t.headers:{},void 0===t.headers.cookie&&void 0===t.headers.Cookie&&void 0===t.cookieJar&&(t.cookieJar=this.ckjar)))}get(t,e=(()=>{})){switch(t.headers&&(delete t.headers["Content-Type"],delete t.headers["Content-Length"],delete t.headers["content-type"],delete t.headers["content-length"]),t.params&&(t.url+="?"+this.queryStr(t.params)),void 0===t.followRedirect||t.followRedirect||((this.isSurge()||this.isLoon())&&(t["auto-redirect"]=!1),this.isQuanX()&&(t.opts?t.opts.redirection=!1:t.opts={redirection:!1})),this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":default:this.isSurge()&&this.isNeedRewrite&&(t.headers=t.headers||{},Object.assign(t.headers,{"X-Surge-Skip-Scripting":!1})),$httpClient.get(t,((t,s,i)=>{!t&&s&&(s.body=i,s.statusCode=s.status?s.status:s.statusCode,s.status=s.statusCode),e(t,s,i)}));break;case"Quantumult X":this.isNeedRewrite&&(t.opts=t.opts||{},Object.assign(t.opts,{hints:!1})),$task.fetch(t).then((t=>{const{statusCode:s,statusCode:i,headers:o,body:r,bodyBytes:a}=t;e(null,{status:s,statusCode:i,headers:o,body:r,bodyBytes:a},r,a)}),(t=>e(t&&t.error||"UndefinedError")));break;case"Node.js":let s=require("iconv-lite");this.initGotEnv(t),this.got(t).on("redirect",((t,e)=>{try{if(t.headers["set-cookie"]){const s=t.headers["set-cookie"].map(this.cktough.Cookie.parse).toString();s&&this.ckjar.setCookieSync(s,null),e.cookieJar=this.ckjar}}catch(t){this.logErr(t)}})).then((t=>{const{statusCode:i,statusCode:o,headers:r,rawBody:a}=t,n=s.decode(a,this.encoding);e(null,{status:i,statusCode:o,headers:r,rawBody:a,body:n},n)}),(t=>{const{message:i,response:o}=t;e(i,o,o&&s.decode(o.rawBody,this.encoding))}));break}}post(t,e=(()=>{})){const s=t.method?t.method.toLocaleLowerCase():"post";switch(t.body&&t.headers&&!t.headers["Content-Type"]&&!t.headers["content-type"]&&(t.headers["content-type"]="application/x-www-form-urlencoded"),t.headers&&(delete t.headers["Content-Length"],delete t.headers["content-length"]),void 0===t.followRedirect||t.followRedirect||((this.isSurge()||this.isLoon())&&(t["auto-redirect"]=!1),this.isQuanX()&&(t.opts?t.opts.redirection=!1:t.opts={redirection:!1})),this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":default:this.isSurge()&&this.isNeedRewrite&&(t.headers=t.headers||{},Object.assign(t.headers,{"X-Surge-Skip-Scripting":!1})),$httpClient[s](t,((t,s,i)=>{!t&&s&&(s.body=i,s.statusCode=s.status?s.status:s.statusCode,s.status=s.statusCode),e(t,s,i)}));break;case"Quantumult X":t.method=s,this.isNeedRewrite&&(t.opts=t.opts||{},Object.assign(t.opts,{hints:!1})),$task.fetch(t).then((t=>{const{statusCode:s,statusCode:i,headers:o,body:r,bodyBytes:a}=t;e(null,{status:s,statusCode:i,headers:o,body:r,bodyBytes:a},r,a)}),(t=>e(t&&t.error||"UndefinedError")));break;case"Node.js":let i=require("iconv-lite");this.initGotEnv(t);const{url:o,...r}=t;this.got[s](o,r).then((t=>{const{statusCode:s,statusCode:o,headers:r,rawBody:a}=t,n=i.decode(a,this.encoding);e(null,{status:s,statusCode:o,headers:r,rawBody:a,body:n},n)}),(t=>{const{message:s,response:o}=t;e(s,o,o&&i.decode(o.rawBody,this.encoding))}));break}}time(t,e=null){const s=e?new Date(e):new Date;let i={"M+":s.getMonth()+1,"d+":s.getDate(),"H+":s.getHours(),"m+":s.getMinutes(),"s+":s.getSeconds(),"q+":Math.floor((s.getMonth()+3)/3),S:s.getMilliseconds()};/(y+)/.test(t)&&(t=t.replace(RegExp.$1,(s.getFullYear()+"").substr(4-RegExp.$1.length)));for(let e in i)new RegExp("("+e+")").test(t)&&(t=t.replace(RegExp.$1,1==RegExp.$1.length?i[e]:("00"+i[e]).substr((""+i[e]).length)));return t}queryStr(t){let e="";for(const s in t){let i=t[s];null!=i&&""!==i&&("object"==typeof i&&(i=JSON.stringify(i)),e+=`${s}=${i}&`)}return e=e.substring(0,e.length-1),e}msg(e=t,s="",i="",o={}){const r=t=>{const{$open:e,$copy:s,$media:i,$mediaMime:o}=t;switch(typeof t){case void 0:return t;case"string":switch(this.getEnv()){case"Surge":case"Stash":default:return{url:t};case"Loon":case"Shadowrocket":return t;case"Quantumult X":return{"open-url":t};case"Node.js":return}case"object":switch(this.getEnv()){case"Surge":case"Stash":case"Shadowrocket":default:{const r={};let a=t.openUrl||t.url||t["open-url"]||e;a&&Object.assign(r,{action:"open-url",url:a});let n=t["update-pasteboard"]||t.updatePasteboard||s;if(n&&Object.assign(r,{action:"clipboard",text:n}),i){let t,e,s;if(i.startsWith("http"))t=i;else if(i.startsWith("data:")){const[t]=i.split(";"),[,o]=i.split(",");e=o,s=t.replace("data:","")}else{e=i,s=(t=>{const e={JVBERi0:"application/pdf",R0lGODdh:"image/gif",R0lGODlh:"image/gif",iVBORw0KGgo:"image/png","/9j/":"image/jpg"};for(var s in e)if(0===t.indexOf(s))return e[s];return null})(i)}Object.assign(r,{"media-url":t,"media-base64":e,"media-base64-mime":o??s})}return Object.assign(r,{"auto-dismiss":t["auto-dismiss"],sound:t.sound}),r}case"Loon":{const s={};let o=t.openUrl||t.url||t["open-url"]||e;o&&Object.assign(s,{openUrl:o});let r=t.mediaUrl||t["media-url"];return i?.startsWith("http")&&(r=i),r&&Object.assign(s,{mediaUrl:r}),console.log(JSON.stringify(s)),s}case"Quantumult X":{const o={};let r=t["open-url"]||t.url||t.openUrl||e;r&&Object.assign(o,{"open-url":r});let a=t["media-url"]||t.mediaUrl;i?.startsWith("http")&&(a=i),a&&Object.assign(o,{"media-url":a});let n=t["update-pasteboard"]||t.updatePasteboard||s;return n&&Object.assign(o,{"update-pasteboard":n}),console.log(JSON.stringify(o)),o}case"Node.js":return}default:return}};if(!this.isMute)switch(this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":default:$notification.post(e,s,i,r(o));break;case"Quantumult X":$notify(e,s,i,r(o));break;case"Node.js":break}if(!this.isMuteLog){let t=["","==============📣系统通知📣=============="];t.push(e),s&&t.push(s),i&&t.push(i),console.log(t.join("\n")),this.logs=this.logs.concat(t)}}debug(...t){this.logLevels[this.logLevel]<=this.logLevels.debug&&(t.length>0&&(this.logs=[...this.logs,...t]),console.log(`${this.logLevelPrefixs.debug}${t.map((t=>t??String(t))).join(this.logSeparator)}`))}info(...t){this.logLevels[this.logLevel]<=this.logLevels.info&&(t.length>0&&(this.logs=[...this.logs,...t]),console.log(`${this.logLevelPrefixs.info}${t.map((t=>t??String(t))).join(this.logSeparator)}`))}warn(...t){this.logLevels[this.logLevel]<=this.logLevels.warn&&(t.length>0&&(this.logs=[...this.logs,...t]),console.log(`${this.logLevelPrefixs.warn}${t.map((t=>t??String(t))).join(this.logSeparator)}`))}error(...t){this.logLevels[this.logLevel]<=this.logLevels.error&&(t.length>0&&(this.logs=[...this.logs,...t]),console.log(`${this.logLevelPrefixs.error}${t.map((t=>t??String(t))).join(this.logSeparator)}`))}log(...t){t.length>0&&(this.logs=[...this.logs,...t]),console.log(t.map((t=>t??String(t))).join(this.logSeparator))}logErr(t,e){switch(this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":case"Quantumult X":default:this.log("",`❗️${this.name}, 错误!`,e,t);break;case"Node.js":this.log("",`❗️${this.name}, 错误!`,e,void 0!==t.message?t.message:t,t.stack);break}}wait(t){return new Promise((e=>setTimeout(e,t)))}done(t={}){const e=((new Date).getTime()-this.startTime)/1e3;switch(this.log("",`🔔${this.name}, 结束! 🕛 ${e} 秒`),this.log(),this.getEnv()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":case"Quantumult X":default:$done(t);break;case"Node.js":process.exit(1)}}}(t,e)}
