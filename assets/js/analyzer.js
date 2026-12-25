/**
 * ResuScore Analyzer Engine
 * Pure client-side resume analysis and scoring.
 * Exposes window.ResuScoreAnalyzer
 */
(function () {
  'use strict';

  const ROLE_PROFILES = {
    software_engineer: {
      label: 'Software Engineer',
      hint: 'Checks for programming fundamentals, DSA, OOP, databases, APIs, Git, and system design.',
      core: [
        'java','python','c++','c','javascript','data structures','algorithms','dsa',
        'object oriented programming','oop','sql','database','dbms','git','github',
        'api','rest','rest api','problem solving','debugging','linux'
      ],
      bonus: [
        'spring boot','docker','kubernetes','aws','cloud','microservices','system design',
        'design patterns','unit testing','testing','ci/cd','agile','multithreading',
        'operating systems','computer networks','node.js','react','typescript'
      ]
    },
    web_developer: {
      label: 'Web Developer',
      hint: 'Checks for HTML, CSS, JavaScript, React, responsive design, APIs and more.',
      core: [
        'html','css','javascript','responsive design','react','git','github',
        'rest api','api','web development','frontend','bootstrap','tailwind',
        'dom','json','cross browser'
      ],
      bonus: [
        'typescript','node.js','express','next.js','vue','angular','webpack','vite',
        'sass','scss','accessibility','seo','performance optimization','figma',
        'mongodb','mysql','postgresql','firebase','redux','testing','jest'
      ]
    },
    java_developer: {
      label: 'Java Developer',
      hint: 'Checks for Core Java, OOP, Spring Boot, SQL, REST APIs, and backend fundamentals.',
      core: [
        'java','core java','object oriented programming','oop','spring','spring boot',
        'hibernate','sql','mysql','database','rest api','api','git','maven','jpa'
      ],
      bonus: [
        'microservices','spring mvc','spring security','junit','testing','docker',
        'aws','ci/cd','kafka','redis','postgresql','mongodb','multithreading',
        'data structures','algorithms','design patterns','linux','tomcat'
      ]
    },
    data_analyst: {
      label: 'Data Analyst',
      hint: 'Checks for Excel, SQL, Python, data visualization, statistics, and dashboards.',
      core: [
        'excel','sql','python','data analysis','data visualization','dashboard',
        'power bi','tableau','statistics','reporting','pivot tables','charts'
      ],
      bonus: [
        'pandas','numpy','matplotlib','seaborn','r','machine learning','a/b testing',
        'data cleaning','etl','google analytics','looker','business intelligence',
        'mysql','postgresql','bigquery','hypothesis testing','regression','storytelling'
      ]
    },
    uiux_designer: {
      label: 'UI/UX Designer',
      hint: 'Checks for Figma, wireframing, prototyping, user research, and design systems.',
      core: [
        'figma','ui design','ux design','user experience','wireframe','wireframing',
        'prototype','prototyping','user research','usability','visual design'
      ],
      bonus: [
        'adobe xd','sketch','photoshop','illustrator','design system','user interface',
        'interaction design','information architecture','persona','user journey',
        'accessibility','responsive design','heuristic evaluation','figjam','typography',
        'color theory','usability testing','html','css'
      ]
    },
    business_marketing: {
      label: 'Business / Marketing',
      hint: 'Checks for marketing strategy, SEO, analytics, communication, and business tools.',
      core: [
        'marketing','digital marketing','seo','social media','content','analytics',
        'communication','presentation','excel','market research','branding'
      ],
      bonus: [
        'google analytics','sem','ppc','email marketing','copywriting','crm',
        'lead generation','campaign','facebook ads','google ads','content marketing',
        'strategy','roi','kpi','powerpoint','canva','hubspot','sales'
      ]
    },
    fresher_general: {
      label: 'Fresher / General',
      hint: 'Checks for a well-rounded fresher resume: projects, skills, education, and fundamentals.',
      core: [
        'communication','teamwork','problem solving','projects','internship','education',
        'ms office','excel','presentation','time management'
      ],
      bonus: [
        'python','java','c','sql','html','css','javascript','git','github',
        'leadership','volunteering','certification','analytical','adaptability',
        'creative thinking','research','documentation'
      ]
    }
  };

  const ACTION_VERBS = [
    'achieved','accelerated','automated','built','created','designed','developed',
    'delivered','deployed','engineered','enhanced','established','executed','expanded',
    'implemented','improved','increased','initiated','integrated','launched','led',
    'managed','optimized','orchestrated','organized','owned','performed','planned',
    'produced','reduced','refactored','resolved','revamped','scaled','shipped',
    'simplified','spearheaded','streamlined','strengthened','transformed','collaborated',
    'coordinated','analyzed','architected','configured','contributed','migrated','tested'
  ];

  const SECTION_DEFS = [
    { key: 'summary',    label: 'Professional Summary / Objective', patterns: ['\\bsummary\\b','\\bobjective\\b','\\bprofile\\b','\\babout me\\b','\\bcareer objective\\b','\\bprofessional summary\\b'] },
    { key: 'education',  label: 'Education',                        patterns: ['\\beducation\\b','\\bacademic\\b','\\bqualification\\b','\\buniversity\\b','\\bcollege\\b','\\bdegree\\b','\\bb\\.?tech\\b','\\bb\\.?e\\b','\\bbachelor\\b','\\bmaster\\b','\\bmca\\b','\\bbca\\b'] },
    { key: 'skills',     label: 'Skills',                           patterns: ['\\bskills\\b','\\btechnical skills\\b','\\btechnologies\\b','\\btech stack\\b','\\btools\\b','\\bcompetencies\\b'] },
    { key: 'projects',   label: 'Projects',                         patterns: ['\\bprojects\\b','\\bproject experience\\b','\\bpersonal projects\\b','\\bacademic projects\\b'] },
    { key: 'experience', label: 'Experience / Internships',         patterns: ['\\bexperience\\b','\\bwork experience\\b','\\binternship\\b','\\binternships\\b','\\bemployment\\b','\\bwork history\\b'] }
  ];

  // Common stopwords to ignore when extracting JD keywords
  const STOPWORDS = new Set([
    'a','about','above','after','again','against','all','am','an','and','any','are','as','at','be','because','been','before','being','below','between','both','but','by','can','could','did','do','does','doing','down','during','each','few','for','from','further','had','has','have','having','he','her','here','hers','herself','him','himself','his','how','i','if','in','into','is','it','its','itself','just','me','more','most','my','myself','no','nor','not','now','of','off','on','once','only','or','other','our','ours','ourselves','out','over','own','s','same','she','should','so','some','such','t','than','that','the','their','theirs','them','themselves','then','there','these','they','this','those','through','to','too','under','until','up','very','was','we','were','what','when','where','which','while','who','whom','why','will','with','you','your','yours','yourself','yourselves',
    'ability','able','across','also','apply','based','best','bring','build','candidate','candidates','company','day','days','etc','etc.','experience','get','good','great','help','ideal','including','job','join','knowledge','least','like','looking','make','may','minimum','must','need','new','one','opportunity','per','plus','position','preferred','proficiency','proficient','qualification','qualifications','required','requirements','responsibilities','responsibility','role','skills','strong','team','teams','time','understanding','use','using','well','work','working','year','years'
  ]);

  function normalize(text) {
    return (text || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u00A0/g, ' ');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasKeyword(textLower, keyword) {
    const k = keyword.toLowerCase().trim();
    if (!k) return false;
    // For multi-word or tokens with symbols like c++, node.js, ci/cd, use a looser boundary
    // Build a pattern that allows start/end or non-alphanum boundaries.
    const escaped = escapeRegex(k).replace(/\s+/g, '\\s+');
    // Custom boundary: not preceded/followed by a letter or digit (allows symbols like + # .)
    const pattern = new RegExp('(^|[^a-z0-9])' + escaped + '(?=$|[^a-z0-9])', 'i');
    return pattern.test(textLower);
  }

  function countMatches(textLower, keywords) {
    const matched = [];
    const missing = [];
    keywords.forEach(kw => {
      if (hasKeyword(textLower, kw)) matched.push(kw);
      else missing.push(kw);
    });
    return { matched, missing };
  }

  function detectContact(text, textLower) {
    const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    // Phone: look for common patterns (international, with spaces/dashes/parens)
    const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/);
    const hasLinkedIn = /linkedin\.com\/in\/[a-z0-9._-]+/i.test(textLower) || /\blinkedin\b/i.test(textLower);
    const hasGitHub = /github\.com\/[a-z0-9._-]+/i.test(textLower) || /\bgithub\b/i.test(textLower);
    const hasPortfolio = /(portfolio|behance\.net|dribbble\.com|personal website|medium\.com\/@)/i.test(textLower) ||
                         /(https?:\/\/(?!.*(linkedin|github)\.)[a-z0-9.-]+\.[a-z]{2,}\/\S*)/i.test(textLower) && !/linkedin|github/i.test(RegExp.lastMatch || '');

    // A bit more careful portfolio detection
    const urlMatches = text.match(/https?:\/\/[^\s)]+/gi) || [];
    const portfolioUrl = urlMatches.find(u => !/linkedin\.com|github\.com/i.test(u));

    return {
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0].trim() : null,
      linkedin: hasLinkedIn,
      github: hasGitHub,
      portfolio: hasPortfolio || !!portfolioUrl,
      linkedinUrl: (text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-z0-9._%-]+\/?/i) || [null])[0],
      githubUrl: (text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-z0-9._-]+\/?/i) || [null])[0]
    };
  }

  function detectSections(textLower) {
    const found = {};
    SECTION_DEFS.forEach(def => {
      const hit = def.patterns.some(p => new RegExp(p, 'i').test(textLower));
      found[def.key] = hit;
    });
    return found;
  }

  function detectActionVerbs(textLower) {
    const found = [];
    ACTION_VERBS.forEach(v => {
      const pattern = new RegExp('(^|[^a-z])' + escapeRegex(v) + '(ed|ing|s|d)?(?=$|[^a-z])', 'i');
      // Simpler: check the base verb presence as a word
      const basePattern = new RegExp('(^|[^a-z])' + escapeRegex(v) + '(?=$|[^a-z])', 'i');
      if (basePattern.test(textLower)) found.push(v);
    });
    return found;
  }

  function detectMetrics(text) {
    const patterns = [
      /\b\d+(?:\.\d+)?\s*%/g,                 // 30%
      /\b\d+(?:\.\d+)?\s*\+/g,                // 10+
      /\$\s?\d[\d,]*(?:\.\d+)?/g,              // $5000
      /\b\d+\s*(?:users|customers|clients|students|projects|applications|apps|pages|features|apis|endpoints|teams|members|people|hours|days|weeks|months|years)\b/gi,
      /\b(?:increased|reduced|improved|decreased|grew|cut|saved|boosted|raised|lowered)\b[^.\n]{0,40}\b\d+/gi,
      /\b\d+(?:\.\d+)?\s*(?:k|m|ms|s|sec|seconds|minutes|hrs|hours)\b/gi
    ];
    const matches = new Set();
    patterns.forEach(re => {
      const m = text.match(re);
      if (m) m.forEach(x => matches.add(x.trim()));
    });
    return Array.from(matches).slice(0, 20);
  }

  function detectBullets(text) {
    const lines = text.split('\n');
    let bulletCount = 0;
    const bulletRe = /^\s*(?:[-*•●◦▪▸]|\d+[.)])\s+/;
    lines.forEach(l => { if (bulletRe.test(l)) bulletCount++; });
    return { bulletCount, hasBullets: bulletCount >= 3 };
  }

  function countWords(text) {
    const tokens = text.trim().match(/[A-Za-z0-9][A-Za-z0-9+.#\/-]*/g);
    return tokens ? tokens.length : 0;
  }

  function extractJDKeywords(jdText, roleProfile) {
    if (!jdText || jdText.trim().length < 40) return [];
    const lower = jdText.toLowerCase();
    const found = new Set();

    // 1. Pick up any known role keywords that appear in the JD (from any profile)
    const allKnown = new Set();
    Object.values(ROLE_PROFILES).forEach(p => {
      p.core.forEach(k => allKnown.add(k.toLowerCase()));
      p.bonus.forEach(k => allKnown.add(k.toLowerCase()));
    });
    // Also include common tech terms not always in profiles
    ['gitlab','bitbucket','jira','confluence','postman','swagger','graphql','grpc',
     'linux','unix','bash','shell','oop','tdd','bdd','sass','less','jquery','php',
     'laravel','django','flask','.net','c#','ruby','rails','go','golang','rust',
     'swift','kotlin','flutter','react native','aws','azure','gcp','terraform',
     'jenkins','github actions','webpack','babel','npm','yarn','figma','adobe xd',
     'powerpoint','word','outlook','salesforce','sap','tableau','power bi','spark',
     'hadoop','airflow','snowflake','redshift','jira','agile','scrum','kanban'
    ].forEach(k => allKnown.add(k));

    allKnown.forEach(k => { if (hasKeyword(lower, k)) found.add(k); });

    // 2. Extract capitalized/technical tokens and common phrases from JD
    // Grab phrases like "REST APIs", "machine learning", "data structures"
    const phraseMatches = lower.match(/\b[a-z][a-z+#.]{1,}(?:\s+[a-z][a-z+#.]{1,}){0,2}\b/g) || [];
    const freq = {};
    phraseMatches.forEach(p => {
      const trimmed = p.trim();
      if (trimmed.length < 3) return;
      if (STOPWORDS.has(trimmed)) return;
      // skip if all words are stopwords
      const parts = trimmed.split(/\s+/);
      if (parts.every(w => STOPWORDS.has(w))) return;
      // prefer tokens that look like skills (contain + # . or are known-ish length)
      const isTechy = /[+#.]|js$|sql$|ml$|ai$/i.test(trimmed);
      const isSingleWordSkill = parts.length === 1 && trimmed.length >= 3 && !STOPWORDS.has(trimmed);
      if (isTechy) {
        found.add(trimmed);
      } else if (parts.length > 1) {
        // multi-word: keep if any word is somewhat technical or it's a known-ish phrase
        const hasMeaningful = parts.some(w => !STOPWORDS.has(w) && w.length > 2);
        if (hasMeaningful && parts.length === 2) {
          freq[trimmed] = (freq[trimmed] || 0) + 1;
        }
      } else if (isSingleWordSkill) {
        freq[trimmed] = (freq[trimmed] || 0) + 1;
      }
    });

    // Add frequent meaningful terms (appear at least twice, or are clearly skill-like)
    Object.entries(freq).forEach(([term, count]) => {
      if (count >= 2 && term.length > 2) found.add(term);
    });

    // 3. Clean up: remove very generic terms and anything that is just a stopword
    const cleaned = Array.from(found).filter(k => {
      if (STOPWORDS.has(k)) return false;
      if (k.length < 2) return false;
      if (/^\d+$/.test(k)) return false;
      return true;
    });

    // Cap to keep it focused
    return cleaned.slice(0, 35);
  }

  function scoreContact(contact) {
    // 25 points total: email 7, phone 6, linkedin 6, github/portfolio 6
    let score = 0;
    const checks = [];
    if (contact.email) { score += 7; checks.push({ label: 'Email address', ok: true, detail: contact.email }); }
    else { checks.push({ label: 'Email address', ok: false, detail: 'No email address found.' }); }

    if (contact.phone) { score += 6; checks.push({ label: 'Phone number', ok: true, detail: contact.phone }); }
    else { checks.push({ label: 'Phone number', ok: false, detail: 'No phone number found.' }); }

    if (contact.linkedin) { score += 6; checks.push({ label: 'LinkedIn profile', ok: true, detail: contact.linkedinUrl || 'LinkedIn mentioned.' }); }
    else { checks.push({ label: 'LinkedIn profile', ok: false, detail: 'Add a LinkedIn profile link.' }); }

    if (contact.github || contact.portfolio) {
      score += 6;
      const detail = contact.githubUrl ? contact.githubUrl : 'Portfolio/link found.';
      checks.push({ label: 'GitHub / Portfolio', ok: true, detail });
    } else {
      checks.push({ label: 'GitHub / Portfolio', ok: false, detail: 'Add a GitHub or portfolio link to show your work.' });
    }
    return { score, max: 25, checks };
  }

  function scoreSections(sectionHits) {
    // 25 points total, 5 per section
    let score = 0;
    const items = [];
    SECTION_DEFS.forEach(def => {
      const present = !!sectionHits[def.key];
      if (present) score += 5;
      items.push({
        key: def.key,
        label: def.label,
        status: present ? 'pass' : 'missing',
        detail: present ? 'Found in your resume.' : 'Not detected. Add a clear "' + def.label.split(' / ')[0] + '" heading.'
      });
    });
    return { score, max: 25, items, foundCount: items.filter(i => i.status === 'pass').length };
  }

  function scoreKeywords(roleProfile, jdKeywords, textLower) {
    // 25 points total. Mix of role core/bonus + JD keywords.
    const roleCore = roleProfile.core;
    const roleBonus = roleProfile.bonus;

    const coreResult = countMatches(textLower, roleCore);
    const bonusResult = countMatches(textLower, roleBonus);

    let jdResult = { matched: [], missing: [] };
    if (jdKeywords.length > 0) {
      jdResult = countMatches(textLower, jdKeywords);
    }

    // Weighting: core 60%, bonus 20%, jd 20% (or core 70/bonus 30 when no JD)
    const coreRatio = roleCore.length ? (coreResult.matched.length / roleCore.length) : 0;
    const bonusRatio = roleBonus.length ? (bonusResult.matched.length / roleBonus.length) : 0;
    const jdRatio = jdKeywords.length ? (jdResult.matched.length / jdKeywords.length) : 0;

    let score;
    if (jdKeywords.length > 0) {
      score = (coreRatio * 15) + (bonusRatio * 5) + (jdRatio * 5);
    } else {
      score = (coreRatio * 18) + (bonusRatio * 7);
    }
    score = Math.round(Math.min(25, score));

    // Build combined lists for display (deduped, role-first)
    const matchedSet = new Set();
    const missingSet = new Set();
    const matched = [];
    const missing = [];

    function add(list, target, set) {
      list.forEach(k => {
        const norm = k.toLowerCase();
        if (set.has(norm)) return;
        set.add(norm);
        target.push(k);
      });
    }
    add(coreResult.matched, matched, matchedSet);
    add(jdResult.matched, matched, matchedSet);
    add(bonusResult.matched, matched, matchedSet);

    add(coreResult.missing, missing, missingSet);
    add(jdResult.missing, missing, missingSet);
    add(bonusResult.missing, missing, missingSet);

    // A keyword that ended up matched shouldn't be in missing
    const finalMissing = missing.filter(k => !matchedSet.has(k.toLowerCase()));

    const totalConsidered = matched.length + finalMissing.length;
    const matchRate = totalConsidered ? Math.round((matched.length / totalConsidered) * 100) : 0;

    return {
      score,
      max: 25,
      matched,
      missing: finalMissing,
      matchRate,
      coreMatched: coreResult.matched.length,
      coreTotal: roleCore.length,
      jdUsed: jdKeywords.length > 0,
      jdMatched: jdResult.matched.length,
      jdTotal: jdKeywords.length
    };
  }

  function scoreImpact(text, textLower) {
    // 15 points total: action verbs (9) + metrics (6)
    const verbs = detectActionVerbs(textLower);
    const metrics = detectMetrics(text);

    let verbScore = 0;
    if (verbs.length >= 8) verbScore = 9;
    else if (verbs.length >= 5) verbScore = 7;
    else if (verbs.length >= 3) verbScore = 5;
    else if (verbs.length >= 1) verbScore = 3;
    else verbScore = 0;

    let metricScore = 0;
    if (metrics.length >= 5) metricScore = 6;
    else if (metrics.length >= 3) metricScore = 5;
    else if (metrics.length >= 2) metricScore = 4;
    else if (metrics.length >= 1) metricScore = 2;
    else metricScore = 0;

    return {
      score: verbScore + metricScore,
      max: 15,
      verbs,
      metrics,
      verbScore,
      metricScore
    };
  }

  function scoreFormatting(text) {
    // 10 points total: word count (5) + bullets (3) + basic readability/structure (2)
    const wordCount = countWords(text);
    const { bulletCount, hasBullets } = detectBullets(text);
    const lineCount = text.split('\n').filter(l => l.trim().length > 0).length;

    let lengthScore = 0;
    let lengthLabel = '';
    if (wordCount >= 350 && wordCount <= 900) { lengthScore = 5; lengthLabel = 'Good length for a strong one-page/two-page resume.'; }
    else if (wordCount >= 250 && wordCount < 350) { lengthScore = 4; lengthLabel = 'A bit short. Add more detail about projects, impact, and skills.'; }
    else if (wordCount > 900 && wordCount <= 1200) { lengthScore = 4; lengthLabel = 'Slightly long. Tighten wording and keep the most relevant details.'; }
    else if (wordCount >= 150 && wordCount < 250) { lengthScore = 2; lengthLabel = 'Too short. Recruiters may not see enough evidence of your skills.'; }
    else if (wordCount > 1200) { lengthScore = 2; lengthLabel = 'Too long. Aim for 400–900 words and focus on impact.'; }
    else { lengthScore = 1; lengthLabel = 'Very little content detected. Add your full resume text.'; }

    let bulletScore = hasBullets ? 3 : (bulletCount > 0 ? 1 : 0);
    let structureScore = (lineCount >= 12) ? 2 : (lineCount >= 6 ? 1 : 0);

    return {
      score: lengthScore + bulletScore + structureScore,
      max: 10,
      wordCount,
      bulletCount,
      hasBullets,
      lengthLabel
    };
  }

  function buildTips(ctx) {
    const tips = [];
    const { contact, sections, keywords, impact, formatting, roleProfile, jdKeywords } = ctx;

    // Contact tips
    if (!contact.email) tips.push({ priority: 'high', title: 'Add your email address', text: 'Recruiters and ATS systems need a clear email. Put it at the top of your resume (e.g., name@email.com).' });
    if (!contact.phone) tips.push({ priority: 'high', title: 'Add your phone number', text: 'Include a reachable phone number with country code so recruiters can contact you quickly.' });
    if (!contact.linkedin) tips.push({ priority: 'medium', title: 'Add your LinkedIn profile', text: 'A LinkedIn URL builds credibility and gives recruiters more context. Add a custom linkedin.com/in/yourname link.' });
    if (!contact.github && !contact.portfolio) tips.push({ priority: 'medium', title: 'Show your work with GitHub or a portfolio', text: 'For technical roles, a GitHub or portfolio link is one of the strongest trust signals. Link to projects you are proud of.' });

    // Section tips
    const missingSections = sections.items.filter(s => s.status === 'missing');
    missingSections.forEach(s => {
      const fix = {
        summary: 'Add a 2–3 line Professional Summary at the top that highlights your role, key skills, and what you bring.',
        education: 'Add an Education section with your degree, institution, year, and CGPA/percentage (if strong).',
        skills: 'Add a Skills section listing your technical and relevant tools. This is critical for ATS keyword matching.',
        projects: 'Add 2–3 projects with a one-line description, the tech stack, and a measurable outcome or result.',
        experience: 'Add Experience or Internships. If you are a fresher, include internships, volunteer work, or freelance projects.'
      };
      tips.push({ priority: (s.key === 'skills' || s.key === 'projects') ? 'high' : 'medium', title: 'Add a ' + s.label + ' section', text: fix[s.key] || ('Add a clear "' + s.label + '" heading.') });
    });

    // Keyword tips
    if (keywords.matchRate < 40) {
      const topMissing = keywords.missing.slice(0, 8);
      if (topMissing.length) {
        tips.push({ priority: 'high', title: 'Add missing role keywords', text: 'Your resume is missing important ' + roleProfile.label + ' keywords like ' + topMissing.slice(0,5).map(k => '"' + k + '"').join(', ') + '. Add the ones you genuinely know to your Skills and project descriptions.' });
      }
    } else if (keywords.matchRate < 70) {
      const topMissing = keywords.missing.slice(0, 6);
      if (topMissing.length) {
        tips.push({ priority: 'medium', title: 'Strengthen your keyword match', text: 'You are on the way. Consider adding: ' + topMissing.map(k => '"' + k + '"').join(', ') + ' (only if they honestly reflect your skills).' });
      }
    }

    if (jdKeywords.length > 0 && keywords.jdTotal > 0) {
      const jdMatchPct = Math.round((keywords.jdMatched / keywords.jdTotal) * 100);
      if (jdMatchPct < 50) {
        tips.push({ priority: 'high', title: 'Tailor your resume to the job description', text: 'You match only ' + jdMatchPct + '% of the keywords found in the pasted JD. Mirror the job\'s language (where truthful) in your Summary, Skills, and project bullets.' });
      }
    }

    // Impact tips
    if (impact.verbs.length < 3) {
      tips.push({ priority: 'high', title: 'Use strong action verbs', text: 'Start bullet points with action verbs like "Built", "Developed", "Optimized", "Designed", "Implemented". This makes your impact clear and ATS-friendly.' });
    } else if (impact.verbs.length < 6) {
      tips.push({ priority: 'medium', title: 'Add a few more action verbs', text: 'You used some action verbs, but you can make bullets stronger. Try verbs like "Automated", "Reduced", "Led", "Delivered", "Improved".' });
    }

    if (impact.metrics.length === 0) {
      tips.push({ priority: 'high', title: 'Quantify your impact with numbers', text: 'Add measurable results (e.g., "Improved page load time by 30%", "Built 5+ REST APIs", "Supported 200+ users"). Numbers make your resume far more convincing.' });
    } else if (impact.metrics.length < 3) {
      tips.push({ priority: 'medium', title: 'Add more measurable results', text: 'You included some numbers — great. Try to quantify more bullets (percentages, counts, time saved, users, revenue, etc.).' });
    }

    // Formatting tips
    if (formatting.wordCount < 250) {
      tips.push({ priority: 'high', title: 'Add more detail to your resume', text: 'Your resume looks too short (' + formatting.wordCount + ' words). Aim for 400–900 words with clear sections, projects, and impact bullets.' });
    } else if (formatting.wordCount > 1200) {
      tips.push({ priority: 'medium', title: 'Trim your resume length', text: 'Your resume is quite long (' + formatting.wordCount + ' words). Aim for 400–900 words. Keep the most relevant and recent information.' });
    }
    if (!formatting.hasBullets) {
      tips.push({ priority: 'medium', title: 'Use bullet points for readability', text: 'Bullet points make your resume easier to scan for both ATS systems and recruiters. Use them under Experience and Projects.' });
    }

    // Good-job tip if score is strong
    if (tips.length === 0) {
      tips.push({ priority: 'good', title: 'Strong resume — nice work!', text: 'Your resume covers the essentials well. For an extra edge, tailor your summary and keywords to each specific job description you apply to.' });
    }

    // Sort by priority
    const order = { high: 0, medium: 1, good: 2 };
    tips.sort((a, b) => (order[a.priority] - order[b.priority]));
    return tips.slice(0, 8);
  }

  function computeSuitability(textLower) {
    const results = [];
    Object.keys(ROLE_PROFILES).forEach(key => {
      const p = ROLE_PROFILES[key];
      const core = countMatches(textLower, p.core);
      const bonus = countMatches(textLower, p.bonus);
      const coreRatio = p.core.length ? core.matched.length / p.core.length : 0;
      const bonusRatio = p.bonus.length ? bonus.matched.length / p.bonus.length : 0;
      const score = Math.round((coreRatio * 75) + (bonusRatio * 25));
      results.push({
        key,
        label: p.label,
        score,
        matched: core.matched.length + bonus.matched.length,
        total: p.core.length + p.bonus.length
      });
    });
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  function getVerdict(score, roleLabel) {
    if (score >= 85) return 'Excellent match for ' + roleLabel + '. Your resume is well-structured and keyword-rich. A few small tweaks can make it even stronger.';
    if (score >= 70) return 'Good match for ' + roleLabel + '. You have a solid foundation — tighten up the missing keywords and impact statements to stand out.';
    if (score >= 50) return 'Decent start for ' + roleLabel + '. Your resume needs more role-specific keywords, clearer sections, and measurable impact to get past ATS filters.';
    return 'Needs work for ' + roleLabel + '. Focus on adding the right keywords, core sections, and quantified achievements. The tips below will guide you.';
  }

  function getGrade(score) {
    if (score >= 85) return { label: 'Excellent', className: 'excellent' };
    if (score >= 70) return { label: 'Good', className: 'good' };
    if (score >= 50) return { label: 'Needs Work', className: 'fair' };
    return { label: 'Poor', className: 'poor' };
  }

  function analyze(resumeText, options) {
    const opts = options || {};
    const roleKey = opts.roleKey && ROLE_PROFILES[opts.roleKey] ? opts.roleKey : 'web_developer';
    const roleProfile = ROLE_PROFILES[roleKey];
    const jdText = normalize(opts.jdText || '');

    const text = normalize(resumeText);
    const textLower = text.toLowerCase();

    const contact = detectContact(text, textLower);
    const sectionHits = detectSections(textLower);
    const jdKeywords = extractJDKeywords(jdText, roleProfile);

    const contactResult = scoreContact(contact);
    const sectionResult = scoreSections(sectionHits);
    const keywordResult = scoreKeywords(roleProfile, jdKeywords, textLower);
    const impactResult = scoreImpact(text, textLower);
    const formatResult = scoreFormatting(text);

    const total = contactResult.score + sectionResult.score + keywordResult.score + impactResult.score + formatResult.score;
    const overall = Math.max(0, Math.min(100, Math.round(total)));

    const categories = [
      { key: 'contact',   label: 'Contact & Links',      score: contactResult.score, max: contactResult.max,  hint: categoryHint('contact', contactResult) },
      { key: 'sections',  label: 'Essential Sections',   score: sectionResult.score, max: sectionResult.max, hint: categoryHint('sections', sectionResult) },
      { key: 'keywords',  label: 'Role & Keyword Match', score: keywordResult.score, max: keywordResult.max, hint: categoryHint('keywords', keywordResult) },
      { key: 'impact',    label: 'Action Verbs & Impact',score: impactResult.score,  max: impactResult.max,  hint: categoryHint('impact', impactResult) },
      { key: 'format',    label: 'Formatting & Length',  score: formatResult.score,  max: formatResult.max,  hint: formatResult.lengthLabel }
    ];

    const suitability = computeSuitability(textLower);
    const grade = getGrade(overall);
    const verdict = getVerdict(overall, roleProfile.label);

    const tips = buildTips({
      contact, sections: sectionResult, keywords: keywordResult,
      impact: impactResult, formatting: formatResult, roleProfile, jdKeywords
    });

    return {
      overall,
      grade,
      verdict,
      roleKey,
      roleLabel: roleProfile.label,
      categories,
      contact: contactResult,
      sections: sectionResult,
      keywords: keywordResult,
      impact: impactResult,
      formatting: formatResult,
      suitability,
      tips,
      jdUsed: jdKeywords.length > 0,
      jdKeywordCount: jdKeywords.length,
      wordCount: formatResult.wordCount,
      analyzedAt: new Date().toISOString()
    };
  }

  function categoryHint(key, result) {
    if (key === 'contact') {
      const missing = result.checks.filter(c => !c.ok).length;
      if (missing === 0) return 'All key contact details found.';
      return missing + ' contact item' + (missing > 1 ? 's' : '') + ' missing.';
    }
    if (key === 'sections') {
      if (result.foundCount === 5) return 'All essential sections detected.';
      return result.foundCount + ' of 5 essential sections detected.';
    }
    if (key === 'keywords') {
      return result.matched.length + ' of ' + (result.matched.length + result.missing.length) + ' keywords matched (' + result.matchRate + '%).';
    }
    if (key === 'impact') {
      return result.verbs.length + ' action verb' + (result.verbs.length === 1 ? '' : 's') + ', ' + result.metrics.length + ' quantified metric' + (result.metrics.length === 1 ? '' : 's') + ' found.';
    }
    return '';
  }

  function getRoleProfiles() {
    // Return a safe copy for UI
    const out = {};
    Object.keys(ROLE_PROFILES).forEach(k => {
      out[k] = { label: ROLE_PROFILES[k].label, hint: ROLE_PROFILES[k].hint };
    });
    return out;
  }

  // Sample resume for demo
  const SAMPLE_RESUME = `Aarav Mehta
Bengaluru, India | aarav.mehta@email.com | +91 98765 43210
LinkedIn: linkedin.com/in/aaravmehta | GitHub: github.com/aaravmehta | Portfolio: aaravmehta.dev

PROFESSIONAL SUMMARY
Motivated and detail-oriented Web Developer with hands-on experience building responsive web applications using HTML, CSS, JavaScript, and React. Strong foundation in REST APIs, Git, and UI development. Seeking an opportunity to build user-focused products and grow as a front-end engineer.

SKILLS
Languages: JavaScript, HTML5, CSS3, Python, SQL
Frameworks/Libraries: React, Bootstrap, Tailwind CSS
Tools: Git, GitHub, VS Code, Figma, Chrome DevTools, Postman
Concepts: Responsive Design, REST APIs, DOM Manipulation, JSON, Accessibility, Basic SEO

PROJECTS
Personal Portfolio Website | HTML, CSS, JavaScript
- Designed and developed a responsive personal portfolio to showcase projects and skills.
- Implemented mobile-first layout and improved page load performance by 30%.
- Deployed the site using GitHub Pages.

Task Manager Web App | React, CSS, LocalStorage
- Built a task management app with add, edit, delete, and filter features.
- Created reusable React components and managed state for a smooth user experience.
- Used LocalStorage to persist user data across sessions.

Weather Dashboard | JavaScript, REST API
- Developed a weather dashboard that fetches real-time data from a public REST API.
- Displayed location-based forecasts with clean UI cards and error handling.
- Optimized API calls to reduce unnecessary requests.

EDUCATION
B.Tech in Computer Science Engineering
ABC Institute of Technology, Bengaluru
2021 - 2025 | CGPA: 8.4/10

EXPERIENCE
Web Development Intern | BrightLabs (Remote)
Jan 2024 - Apr 2024
- Collaborated with a team of 4 to build responsive landing pages using HTML, CSS, and JavaScript.
- Converted Figma designs into pixel-perfect web pages and improved UI consistency.
- Fixed 15+ UI bugs and enhanced cross-browser compatibility.

CERTIFICATIONS
- Responsive Web Design - freeCodeCamp
- JavaScript Essentials - Cisco Networking Academy
`;

  window.ResuScoreAnalyzer = {
    analyze,
    getRoleProfiles,
    ROLE_PROFILES,
    SAMPLE_RESUME
  };
})();
