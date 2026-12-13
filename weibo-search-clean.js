let url = ($request && $request.url) || "";
let body = $response.body;
let resp_data;

try {
  if (!body) {
    $done({});
    return;
  }
  resp_data = JSON.parse(body);
  if (!resp_data || typeof resp_data !== "object" || Array.isArray(resp_data)) {
    $done({});
    return;
  }

  if (url.includes("/search/finder?")) {
    console.log('进入发现页...');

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
    console.log('刷新发现页...');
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
    console.log('处理微博热搜页面广告结束💕💕');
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
    console.log('处理微博超话页面广告结束💕💕');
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
    console.log('处理微博详情页面广告结束💕💕');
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
        console.log('处理话题页面广告');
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
    console.log('处理话题页面广告结束💕💕');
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
        console.log(`保留的card_type = ${cardType}`);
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
    console.log('处理超话tab页广告结束💕💕');
  }

  if (url.includes("/comments/mix_comments?")) {
    if (Array.isArray(resp_data.datas)) {
      resp_data.datas = resp_data.datas.filter(item => !item || item.adType !== "广告");
    }
    console.log('处理评论区广告结束💕💕');
  }
  if (url.includes("/statuses/container_detail_comment?") || url.includes("/statuses/container_detail_mix?")) {
    if (Array.isArray(resp_data.items)) {
      resp_data.items = resp_data.items.filter(item => !item || (item.type !== "trend" && !item.commentAdType));
    }
    console.log('处理评论区广告结束💕💕');
  }

  if (url.includes("/statuses/container_detail_forward?")) {
    if (Array.isArray(resp_data.items)) {
      resp_data.items = resp_data.items.filter(item => item && item.type === "forward");
    }
    console.log('处理转发区广告结束💕💕');
  }

  console.log('广告数据处理完毕🧧🧧');
} catch (e) {
  console.log('脚本运行出现错误，部分广告未去除⚠️');
  console.log('错误信息：' + e.message);
  $done({});
  return;
}
$done({body:JSON.stringify(resp_data)});

function processPayload(payload) {
  if (!payload) {
    return;
  }

  if (Array.isArray(payload.items)) {
    payload.items = [];
  }
}

function removeChannelsTabs(channels) {

  if (Array.isArray(channels) && channels.length > 1) {
    channels.splice(1);
  }
}

function removeHeaderAds(headerItems) {
  removeCommonAds(headerItems);
  for (let i = 0; i < headerItems.length; i++) {
    if (headerItems[i].items) {
      removeCommonAds(headerItems[i].items);
    }
  }
}

function removeCommonAds(items) {

  const cardTypes = [17, 235, 101];

  let firstVerticalFound = false;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type === "vertical") {
      if (!firstVerticalFound) {
        firstVerticalFound = true;
        continue;
      }
      console.log('移除内嵌的模块💕💕');
      items[i] = {};
      continue;
    }

    const card_type = items[i].data?.card_type;
    console.log(`card_type = ${card_type}`);

    if (card_type && !cardTypes.includes(card_type)) {
      console.log(`移除多余的模块：${card_type}💕💕`);
      items[i] = {};
      continue;
    }

    if (card_type === 17) {
      console.log('处理微博热搜模块17💕');
      removeHotSearchAds(items[i].data.group);
    } else if (card_type === 235) {
      console.log('处理微博热搜模块235💕');
      removeHotSearchAds(items[i].data.channel_list[0]?.group);
    }

    deleteCommonAndSemanticBrandParams(items[i])
  }
}

function removeHotSearchAds(groups) {
  if (!groups) return;
  console.log('移除发现页热搜广告开始💕');
  for (let i = groups.length - 1; i >= 0; i--) {
    const group = groups[i];
    if (group.itemid?.includes("is_ad_pos") || group.itemid?.includes("city_code") || group.promotion) {
      groups.splice(i, 1);
    }
  }
  console.log('移除发现页热搜广告结束💕💕');
}

function removeCategoryFeedAds(items) {
  console.log('移除发现页热门微博广告💕');
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.category === "feed" && item.data && item.data.mblogtypename === "广告") {
      items.splice(i, 1);
    }
  }
}

function removePageDataAds(items) {
  if (!Array.isArray(items)) return;
  console.log('移除微博首页的多余tab页💕');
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
