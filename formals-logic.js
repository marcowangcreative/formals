/* Shot-list rules for Formals. No DOM. Loaded by wedding-shot-list.html
   and by test/parent-omit.mjs. Missing omit flags mean the parent attends. */
(function (root) {
  var A = '\u2019';
  var PARENT_KEYS = ['brideMom', 'brideDad', 'groomMom', 'groomDad'];
  var DEFAULT_ROLE_LABELS = {
    bride: 'Bride',
    groom: 'Groom',
    brideMom: 'Mom',
    brideDad: 'Dad',
    groomMom: 'Mom',
    groomDad: 'Dad',
    officiant: 'Officiant',
  };
  var GROUP_IDS = ['couple', 'brideParents', 'groomParents', 'siblings', 'grandparents', 'extended', 'party', 'officiant'];
  var STEP_ROLES = ['Stepdad', 'Stepmom', 'Step-parent'];
  var ARRAY_KEYS = ['brideSiblings', 'groomSiblings', 'brideGrandparents', 'groomGrandparents', 'brideExtended', 'groomExtended', 'bridesmaids', 'groomsmen', 'brideStepSiblings', 'groomStepSiblings', 'custom', 'customOrder'];

  function blankState() {
    return {
      bride: '', groom: '',
      brideMom: '', brideDad: '',
      groomMom: '', groomDad: '',
      officiant: '',
      brideSiblings: [], groomSiblings: [],
      brideGrandparents: [], groomGrandparents: [],
      brideExtended: [], groomExtended: [],
      bridesmaids: [], groomsmen: [],
      brideStepParents: [], groomStepParents: [],
      brideStepSiblings: [], groomStepSiblings: [],
      brideParentsStatus: 'together',
      groomParentsStatus: 'together',
      omittedParents: {},
      roleLabels: {},
      groupsOff: {},
      eventNotes: '',
      shotNotes: {},
      disabled: {},
      done: {},
      callOverrides: {},
      passphrase: '',
      custom: [],
      sortMode: 'default',
      customOrder: [],
      eventDate: '',
    };
  }

  function customText(c) {
    if (typeof c === 'string') return c;
    if (c && typeof c === 'object' && typeof c.text === 'string') return c.text;
    return '';
  }

  function normalizeStepParents(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (p, i) {
      if (!p || typeof p !== 'object') return null;
      var pairsWith = p.pairsWith === 'dad' ? 'dad' : 'mom';
      var role = STEP_ROLES.indexOf(p.role) !== -1 ? p.role : (pairsWith === 'dad' ? 'Stepmom' : 'Stepdad');
      return {
        id: String(p.id || ('sp' + i)),
        name: String(p.name || ''),
        pairsWith: pairsWith,
        role: role,
      };
    }).filter(Boolean);
  }

  function normalizeState(state) {
    ARRAY_KEYS.forEach(function (k) {
      if (!Array.isArray(state[k])) state[k] = [];
    });
    ['bride', 'groom', 'brideMom', 'brideDad', 'groomMom', 'groomDad', 'officiant', 'eventDate', 'eventNotes', 'sortMode', 'passphrase'].forEach(function (k) {
      if (typeof state[k] !== 'string') state[k] = '';
    });
    state.passphrase = state.passphrase.trim();
    if (!state.sortMode) state.sortMode = 'default';
    if (state.brideParentsStatus !== 'separate') state.brideParentsStatus = 'together';
    if (state.groomParentsStatus !== 'separate') state.groomParentsStatus = 'together';
    ['disabled', 'shotNotes', 'roleLabels', 'groupsOff', 'omittedParents', 'done', 'callOverrides'].forEach(function (k) {
      if (!state[k] || typeof state[k] !== 'object' || Array.isArray(state[k])) state[k] = {};
    });
    Object.keys(state.omittedParents).forEach(function (k) {
      if (PARENT_KEYS.indexOf(k) === -1 || state.omittedParents[k] !== true) delete state.omittedParents[k];
    });
    Object.keys(state.done).forEach(function (k) {
      if (state.done[k] !== true) delete state.done[k];
    });
    Object.keys(state.callOverrides).forEach(function (k) {
      state.callOverrides[k] = String(state.callOverrides[k] || '');
      if (!state.callOverrides[k].trim()) delete state.callOverrides[k];
    });
    state.brideStepParents = normalizeStepParents(state.brideStepParents);
    state.groomStepParents = normalizeStepParents(state.groomStepParents);
    state.custom = state.custom.map(customText).map(function (t) { return t.trim(); }).filter(Boolean);
    state.eventNotes = String(state.eventNotes || '');
    Object.keys(state.shotNotes).forEach(function (k) {
      state.shotNotes[k] = String(state.shotNotes[k] || '');
      if (!state.shotNotes[k].trim()) delete state.shotNotes[k];
    });
    return state;
  }

  function adopt(data) {
    var next = blankState();
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      Object.keys(data).forEach(function (k) { next[k] = data[k]; });
    }
    return normalizeState(next);
  }

  function rolePlain(state, key) {
    var custom = state.roleLabels && String(state.roleLabels[key] || '').trim();
    return custom || DEFAULT_ROLE_LABELS[key] || key;
  }

  function isOmitted(state, key) {
    return !!(state.omittedParents && state.omittedParents[key] === true);
  }

  function poss(name) {
    return String(name) + A + 's';
  }

  function whoName(state, side) {
    var n = String(state[side] || '').trim();
    return n || rolePlain(state, side);
  }

  function parentsTogether(state, side) {
    return state[side + 'ParentsStatus'] !== 'separate';
  }

  function personMember(state, key) {
    var name = String(state[key] || '').trim();
    return {
      id: key,
      missing: !name,
      names: name ? [name] : [],
      placeholder: rolePlain(state, key),
    };
  }

  function parentMember(state, key) {
    if (isOmitted(state, key)) return null;
    return personMember(state, key);
  }

  function presentParents(state, side) {
    return [parentMember(state, side + 'Mom'), parentMember(state, side + 'Dad')].filter(Boolean);
  }

  function coupleMembers(state) {
    return [personMember(state, 'bride'), personMember(state, 'groom')];
  }

  function listMember(state, key, fallback) {
    var names = (Array.isArray(state[key]) ? state[key] : []).map(function (n) { return String(n).trim(); }).filter(Boolean);
    return {
      id: 'list:' + key,
      missing: names.length === 0,
      names: names,
      placeholder: fallback,
    };
  }

  function namedList(state, key) {
    var names = (Array.isArray(state[key]) ? state[key] : []).map(function (n) { return String(n).trim(); }).filter(Boolean);
    if (!names.length) return null;
    return { id: 'list:' + key, missing: false, names: names, placeholder: '' };
  }

  function signature(members) {
    return members.map(function (m) { return m.id; }).slice().sort().join('|');
  }

  function addShot(shots, seen, shot) {
    if (!shot || !shot.members || !shot.members.length) return;
    var sig = signature(shot.members);
    if (seen[sig]) return;
    seen[sig] = true;
    shot.sig = sig;
    shot.includesCouple = shot.members.some(function (m) { return m.id === 'bride'; }) &&
      shot.members.some(function (m) { return m.id === 'groom'; });
    shots.push(shot);
  }

  function parentBlock(state, side, shots, seen) {
    var who = whoName(state, side);
    var self = personMember(state, side);
    var couple = coupleMembers(state);
    var mom = parentMember(state, side + 'Mom');
    var dad = parentMember(state, side + 'Dad');
    var present = [mom, dad].filter(Boolean);
    var group = side + 'Parents';
    var prefix = side === 'bride' ? 'b' : 'c';
    var together = parentsTogether(state, side);

    function pushOne(p, id, label, members) {
      addShot(shots, seen, { id: id, side: side, group: group, label: label, members: members });
    }

    if (together) {
      present.forEach(function (p) {
        var solo = prefix + (p.id.slice(-3) === 'Dad' ? '3' : '2');
        pushOne(p, solo, who + ' + ' + rolePlain(state, p.id), [self, p]);
      });
      if (present.length === 2) {
        pushOne(null, prefix + '4', who + ' + both parents', [self, mom, dad]);
        pushOne(null, prefix + '1', 'Couple + ' + poss(who) + ' parents', couple.concat([mom, dad]));
      } else if (present.length === 1) {
        var only = present[0];
        pushOne(null, prefix + '1', 'Couple + ' + poss(who) + ' ' + rolePlain(state, only.id), couple.concat([only]));
      }
    } else {
      present.forEach(function (p) {
        var dadSide = p.id.slice(-3) === 'Dad';
        pushOne(p, prefix + (dadSide ? '3' : '2'), who + ' + ' + rolePlain(state, p.id), [self, p]);
        pushOne(p, prefix + (dadSide ? '1d' : '1m'), 'Couple + ' + poss(who) + ' ' + rolePlain(state, p.id), couple.concat([p]));
      });
    }

    (state[side + 'StepParents'] || []).forEach(function (sp) {
      var stepName = String(sp.name || '').trim();
      if (!stepName) return;
      var bioKey = side + (sp.pairsWith === 'dad' ? 'Dad' : 'Mom');
      var bio = parentMember(state, bioKey);
      var step = { id: 'step:' + sp.id, missing: false, names: [stepName], placeholder: sp.role || 'Step-parent' };
      var stepRole = sp.role || 'Step-parent';
      if (bio) {
        var bioRole = rolePlain(state, bioKey);
        addShot(shots, seen, {
          id: 'step_' + sp.id + '_trio',
          side: side, group: group,
          label: who + ' + ' + bioRole + ' and ' + stepRole,
          members: [self, bio, step],
        });
        addShot(shots, seen, {
          id: 'step_' + sp.id + '_couple',
          side: side, group: group,
          label: 'Couple + ' + bioRole + ' and ' + stepRole,
          members: couple.concat([bio, step]),
        });
      } else {
        addShot(shots, seen, {
          id: 'step_' + sp.id + '_couple',
          side: side, group: group,
          label: 'Couple + ' + stepRole,
          members: couple.concat([step]),
        });
      }
      addShot(shots, seen, {
        id: 'step_' + sp.id + '_solo',
        side: side, group: group,
        label: who + ' + ' + stepRole,
        members: [self, step],
      });
    });
  }

  function immediateFamily(state, side, shots, seen) {
    var who = whoName(state, side);
    var couple = coupleMembers(state);
    var self = personMember(state, side);
    var sibs = listMember(state, side + 'Siblings', poss(rolePlain(state, side)) + ' siblings');
    var present = presentParents(state, side);
    var together = parentsTogether(state, side);
    var id = side === 'bride' ? 'd1' : 'e1';
    var soloId = side === 'bride' ? 'd2' : 'e2';
    var group = 'siblings';

    if (together || present.length === 0) {
      var label = present.length
        ? 'Couple + ' + poss(who) + ' immediate family'
        : 'Couple + ' + poss(who) + ' siblings';
      addShot(shots, seen, { id: id, side: side, group: group, label: label, members: couple.concat(present, [sibs]) });
    } else if (present.length === 2) {
      present.forEach(function (p) {
        var suffix = p.id.slice(-3) === 'Dad' ? 'd' : 'm';
        addShot(shots, seen, {
          id: id + suffix,
          side: side, group: group,
          label: 'Couple + ' + poss(who) + ' family with ' + rolePlain(state, p.id),
          members: couple.concat([p, sibs]),
        });
      });
    } else {
      var p = present[0];
      var suffix = p.id.slice(-3) === 'Dad' ? 'd' : 'm';
      addShot(shots, seen, {
        id: id + suffix,
        side: side, group: group,
        label: 'Couple + ' + poss(who) + ' family with ' + rolePlain(state, p.id),
        members: couple.concat([p, sibs]),
      });
    }

    addShot(shots, seen, {
      id: soloId, side: side, group: group,
      label: who + ' + siblings',
      members: [self, sibs],
    });

    var steps = state[side + 'StepSiblings'] || [];
    var bios = state[side + 'Siblings'] || [];
    if (steps.length) {
      var stepList = listMember(state, side + 'StepSiblings', 'step-siblings');
      addShot(shots, seen, {
        id: 'ss_' + side, side: side, group: group,
        label: who + ' + step-siblings',
        members: [self, stepList],
      });
      if (bios.length) {
        var combinedNames = bios.concat(steps).map(function (n) { return String(n).trim(); }).filter(Boolean);
        addShot(shots, seen, {
          id: 'ss_' + side + '_all', side: side, group: group,
          label: who + ' + all siblings',
          members: [self, { id: 'list:' + side + 'AllSiblings', missing: !combinedNames.length, names: combinedNames, placeholder: 'siblings' }],
        });
      }
      addShot(shots, seen, {
        id: 'ss_' + side + '_couple', side: side, group: group,
        label: 'Couple + ' + poss(who) + ' step-siblings',
        members: couple.concat([stepList]),
      });
    }
  }

  function extended(state, side, id, shots, seen) {
    var who = whoName(state, side);
    var role = rolePlain(state, side);
    addShot(shots, seen, {
      id: id,
      side: side,
      group: 'extended',
      label: 'Couple + ' + poss(who) + ' extended family',
      members: coupleMembers(state).concat(
        presentParents(state, side),
        [listMember(state, side + 'Siblings', poss(role) + ' siblings')],
        [listMember(state, side + 'Extended', poss(role) + ' extended family')]
      ),
    });
  }

  function buildShots(state) {
    var shots = [];
    var seen = {};
    var couple = coupleMembers(state);
    addShot(shots, seen, {
      id: 'a1', side: 'both', group: 'couple', label: 'The couple', members: couple,
    });

    parentBlock(state, 'bride', shots, seen);
    parentBlock(state, 'groom', shots, seen);

    var brideParents = presentParents(state, 'bride');
    var groomParents = presentParents(state, 'groom');
    if (brideParents.length && groomParents.length) {
      addShot(shots, seen, {
        id: 'a2', side: 'both', group: 'couple', label: 'Both families',
        members: couple.concat(brideParents, groomParents),
      });
    }

    immediateFamily(state, 'bride', shots, seen);
    immediateFamily(state, 'groom', shots, seen);

    var sibLists = ['brideSiblings', 'brideStepSiblings', 'groomSiblings', 'groomStepSiblings'].map(function (key) {
      return namedList(state, key);
    }).filter(Boolean);
    addShot(shots, seen, {
      id: 'f1', side: 'both', group: 'siblings', label: 'Couple + all siblings',
      members: couple.concat(sibLists.length ? sibLists : [{
        id: 'list:allSiblings', missing: true, names: [], placeholder: 'all siblings',
      }]),
    });

    addShot(shots, seen, {
      id: 'g1', side: 'bride', group: 'grandparents',
      label: 'Couple + ' + poss(whoName(state, 'bride')) + ' grandparents',
      members: couple.concat([listMember(state, 'brideGrandparents', poss(rolePlain(state, 'bride')) + ' grandparents')]),
    });
    addShot(shots, seen, {
      id: 'g2', side: 'groom', group: 'grandparents',
      label: 'Couple + ' + poss(whoName(state, 'groom')) + ' grandparents',
      members: couple.concat([listMember(state, 'groomGrandparents', poss(rolePlain(state, 'groom')) + ' grandparents')]),
    });

    extended(state, 'bride', 'g3', shots, seen);
    extended(state, 'groom', 'g4', shots, seen);

    addShot(shots, seen, {
      id: 'h1', side: 'both', group: 'party', label: 'Full wedding party',
      members: couple.concat([
        listMember(state, 'bridesmaids', 'bridesmaids'),
        listMember(state, 'groomsmen', 'groomsmen'),
      ]),
    });
    addShot(shots, seen, {
      id: 'h2', side: 'bride', group: 'party',
      label: whoName(state, 'bride') + ' + bridesmaids',
      members: [personMember(state, 'bride'), listMember(state, 'bridesmaids', 'bridesmaids')],
    });
    addShot(shots, seen, {
      id: 'h3', side: 'groom', group: 'party',
      label: whoName(state, 'groom') + ' + groomsmen',
      members: [personMember(state, 'groom'), listMember(state, 'groomsmen', 'groomsmen')],
    });
    addShot(shots, seen, {
      id: 'i1', side: 'both', group: 'officiant',
      label: 'With the ' + rolePlain(state, 'officiant'),
      members: couple.concat([personMember(state, 'officiant')]),
    });

    (state.custom || []).forEach(function (c, i) {
      var text = customText(c).trim();
      if (!text) return;
      var parts = text.split(/\s*[+&,]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
      shots.push({
        id: 'custom_' + i,
        side: 'both',
        group: 'custom',
        label: 'Custom shot',
        custom: true,
        customIndex: i,
        plain: text,
        includesCouple: false,
        sig: 'custom:' + i,
        members: [{ id: 'custom:' + i, missing: false, names: parts.length ? parts : [text], placeholder: '' }],
      });
    });

    return shots.filter(function (s) {
      return s.group === 'custom' || !state.groupsOff[s.group];
    });
  }

  function knownCount(shot) {
    return (shot.members || []).reduce(function (n, m) { return n + ((m.names && m.names.length) || 0); }, 0);
  }

  function plainShot(shot) {
    if (shot.custom) return shot.plain || '';
    return (shot.members || []).map(function (m) {
      if (m.names && m.names.length) return m.names.join(' & ');
      return m.placeholder || '';
    }).filter(Boolean).join(' + ');
  }

  function callInfo(state, shot) {
    var people = knownCount(shot);
    if (shot.custom) {
      var text = String(shot.plain || '').trim();
      return { text: text || 'Names not added yet', missing: !text, people: text ? people : 0 };
    }
    var ov = state.callOverrides && String(state.callOverrides[shot.id] || '').trim();
    if (ov) {
      var names = ov.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var coupleKnown = shot.includesCouple
        ? (shot.members || []).filter(function (m) { return m.id === 'bride' || m.id === 'groom'; }).reduce(function (n, m) { return n + m.names.length; }, 0)
        : 0;
      var onlyCouple = (shot.members || []).every(function (m) { return m.id === 'bride' || m.id === 'groom'; });
      return { text: names.join(', '), missing: false, people: onlyCouple ? names.length : coupleKnown + names.length, override: true };
    }
    if ((shot.members || []).some(function (m) { return m.missing; })) {
      return { text: 'Names not added yet', missing: true, people: people };
    }
    var only = (shot.members || []).every(function (m) { return m.id === 'bride' || m.id === 'groom'; });
    var shown = (shot.includesCouple && !only)
      ? shot.members.filter(function (m) { return m.id !== 'bride' && m.id !== 'groom'; })
      : shot.members;
    return { text: shown.flatMap(function (m) { return m.names || []; }).join(', '), missing: false, people: people };
  }

  function orderShots(state, shots) {
    shots.forEach(function (s) { s.count = knownCount(s); });
    var mode = state.sortMode || 'default';
    var sorted;
    if (mode === 'largest') {
      sorted = shots.slice().sort(function (a, b) { return b.count - a.count; });
    } else if (mode === 'smallest') {
      sorted = shots.slice().sort(function (a, b) { return a.count - b.count; });
    } else if (mode === 'efficient' || mode === 'efficient-bride') {
      var firstSide = mode === 'efficient-bride' ? 'bride' : 'groom';
      var secondSide = firstSide === 'groom' ? 'bride' : 'groom';
      var bySide = function (side) {
        return shots.filter(function (s) { return s.side === side; }).sort(function (a, b) { return b.count - a.count; });
      };
      sorted = bySide('both').concat(bySide(firstSide), bySide(secondSide));
    } else if (mode === 'custom') {
      var order = (state.customOrder || []).slice();
      shots.forEach(function (s) { if (order.indexOf(s.id) === -1) order.push(s.id); });
      order = order.filter(function (id) { return shots.some(function (s) { return s.id === id; }); });
      var rank = function (id) {
        var i = order.indexOf(id);
        return i === -1 ? Infinity : i;
      };
      sorted = shots.slice().sort(function (a, b) { return rank(a.id) - rank(b.id); });
    } else {
      sorted = shots.slice();
    }
    sorted.forEach(function (s, i) { s.n = i + 1; });
    return sorted;
  }

  function progressRight(left, off) {
    if (off) return left + ' left, ' + off + ' off';
    return left + ' left';
  }

  function familyStarted(state) {
    var keys = ['bride', 'groom', 'brideMom', 'brideDad', 'groomMom', 'groomDad', 'officiant'];
    if (keys.some(function (k) { return String(state[k] || '').trim(); })) return true;
    if (PARENT_KEYS.some(function (k) { return isOmitted(state, k); })) return true;
    var lists = ['brideSiblings', 'groomSiblings', 'brideGrandparents', 'groomGrandparents', 'brideExtended', 'groomExtended', 'bridesmaids', 'groomsmen', 'brideStepSiblings', 'groomStepSiblings'];
    if (lists.some(function (k) { return (state[k] || []).length; })) return true;
    if (['brideStepParents', 'groomStepParents'].some(function (k) {
      return (state[k] || []).some(function (p) { return p && String(p.name || '').trim(); });
    })) return true;
    if ((state.custom || []).length) return true;
    if ((state.eventNotes || '').trim()) return true;
    return false;
  }

  function eventTitle(state, coupleNames) {
    var b = String(state.bride || '').trim();
    var g = String(state.groom || '').trim();
    if (b || g) return (b || 'Bride') + ' & ' + (g || 'Groom');
    if (coupleNames) return coupleNames;
    return 'Bride & Groom';
  }

  root.FormalsLogic = {
    A: A,
    PARENT_KEYS: PARENT_KEYS,
    DEFAULT_ROLE_LABELS: DEFAULT_ROLE_LABELS,
    GROUP_IDS: GROUP_IDS,
    STEP_ROLES: STEP_ROLES,
    ARRAY_KEYS: ARRAY_KEYS,
    blankState: blankState,
    normalizeState: normalizeState,
    adopt: adopt,
    rolePlain: rolePlain,
    isOmitted: isOmitted,
    poss: poss,
    buildShots: buildShots,
    orderShots: orderShots,
    plainShot: plainShot,
    callInfo: callInfo,
    knownCount: knownCount,
    progressRight: progressRight,
    familyStarted: familyStarted,
    eventTitle: eventTitle,
    presentParents: presentParents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
