/**
 * Waldo Panozo - Portfolio V2
 * Custom JavaScript for interactive features
 */

(function($) {
  'use strict';

  $(document).ready(function() {
    // ============================================
    // Resume API Integration
    // ============================================
    (function integrateResumeApi() {
      if (!window.fetch) {
        console.warn('Resume API integration skipped: fetch not supported.');
        return;
      }

      var defaultBaseUrl = 'https://api.waldo.panozo.info';
      var apiBase = (window.__RESUME_API_BASE_URL__ || defaultBaseUrl).replace(/\/$/, '');
      var fallbackUrl = (window.__RESUME_FALLBACK_URL__ || 'assets/data/resume-fallback.json').replace(/^\//, '');
      var visitContext = captureVisitContext();
      var currentPid = resolvePostulationPid();
      var hasActiveVariant = false;
      var activeVariantMeta = {};

      var SKILL_CARD_META = {
        programming_languages: { title: 'Programming Languages', icon: 'fa fa-code' },
        frameworks: { title: 'Frameworks & Tools', icon: 'fa fa-cogs' },
        databases: { title: 'Databases', icon: 'fa fa-database' },
        project_management: { title: 'Project Management', icon: 'fa fa-tasks' },
        languages: { title: 'Languages', icon: 'fa fa-language' },
      };

      var SOCIAL_ICONS = {
        linkedin: 'fa fa-linkedin',
        github: 'fa fa-github',
        blog: 'fa fa-globe',
        facebook: 'fa fa-facebook',
        twitter: 'fa fa-twitter',
        x: 'fa fa-twitter',
      };

      var PORTFOLIO_NO_IMAGE = 'assets/img/no-image.webp';

      function portfolioImageSrc(item) {
        var src = item && item.image ? String(item.image).trim() : '';
        if (!src) {
          return PORTFOLIO_NO_IMAGE;
        }
        if (/^https?:\/\//i.test(src)) {
          return src;
        }
        if (src.charAt(0) === '/') {
          return resolveMediaUrl(src);
        }
        return src;
      }

      function hasCustomPortfolioImage(item) {
        return !!(item && item.image && String(item.image).trim());
      }

      function setNodeText(node, value, transform) {
        if (!node || typeof value === 'undefined' || value === null) {
          return;
        }

        if (Array.isArray(value)) {
          value = value.join(' · ');
        }

        var finalValue = value;
        var nodeTransform = transform || node.dataset.profileTransform;
        if (nodeTransform === 'uppercase' && typeof finalValue === 'string') {
          finalValue = finalValue.toUpperCase();
        }

        node.textContent = finalValue;
      }

      function escapeHtml(value) {
        return String(value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function renderStats(stats) {
        var container = document.querySelector('[data-profile-stats]');
        if (!container || !Array.isArray(stats) || !stats.length) {
          return;
        }

        container.innerHTML = stats.map(function(stat) {
          if (!stat || !stat.value || !stat.label) {
            return '';
          }

          return (
            '<div class="stat-item">' +
              '<div class="stat-number">' + stat.value + '</div>' +
              '<div class="stat-label">' + stat.label + '</div>' +
            '</div>'
          );
        }).join('');
      }

      function hydrateProfile(profile) {
        if (!profile || typeof profile !== 'object') {
          return;
        }

        document.querySelectorAll('[data-profile-field]').forEach(function(node) {
          var field = node.dataset.profileField;
          if (!field) return;
          setNodeText(node, profile[field]);
        });

        renderStats(profile.stats);
      }

      function resolveAchievementIcon(item) {
        if (item && typeof item.icon === 'string' && item.icon.trim() !== '') {
          var icon = item.icon.trim();
          return icon.indexOf('fa-') === 0 ? icon : 'fa-' + icon.replace(/^fa-/, '');
        }

        var title = String((item && item.title) || '').toLowerCase();
        if (/vehicle|search|sema|automotive|car/.test(title)) {
          return 'fa-car';
        }
        if (/productivity|%|growth|efficiency|orchestration/.test(title)) {
          return 'fa-line-chart';
        }
        if (/hackathon|winner|award/.test(title)) {
          return 'fa-trophy';
        }
        if (/trading|finance|algorithmic|mt5|quant/.test(title)) {
          return 'fa-exchange';
        }
        if (/user|served|80k|platform|biometric|scholarship/.test(title)) {
          return 'fa-users';
        }

        return 'fa-star';
      }

      function hydrateAbout(about) {
        if (!about || typeof about !== 'object') {
          return;
        }

        var bioNode = document.querySelector('[data-about-bio]');
        if (bioNode && about.bio) {
          setNodeText(bioNode, about.bio);
        }

        // Render full bio in the about section
        var bioFullNode = document.querySelector('[data-about-bio-full]');
        if (bioFullNode && about.bio_full) {
          // Split bio_full by newlines to create paragraphs
          var paragraphs = about.bio_full.split('\n\n').filter(function(p) { return p.trim(); });
          bioFullNode.innerHTML = paragraphs.map(function(para) {
            return '<p>' + para.trim() + '</p>';
          }).join('');
        } else if (bioFullNode && about.bio) {
          // Fallback to bio if bio_full is not available
          bioFullNode.innerHTML = '<p>' + about.bio + '</p>';
        }

        var rolesList = document.querySelector('[data-about-roles]');
        if (rolesList && Array.isArray(about.roles)) {
          rolesList.innerHTML = about.roles.map(function(role) {
            return '<li><i class="fa fa-check-circle"></i> <strong>' + role + '</strong></li>';
          }).join('');
        }

        var achievementsTrack = document.querySelector('[data-achievements-track]');
        if (achievementsTrack && Array.isArray(about.achievements)) {
          achievementsTrack.innerHTML = about.achievements.map(function(item) {
            if (!item || !item.title || !item.description) {
              return '';
            }

            return (
              '<div class="achievement-slide">' +
                '<article class="achievement-card">' +
                  '<div class="achievement-card-icon"><i class="fa ' + resolveAchievementIcon(item) + '"></i></div>' +
                  '<h4 class="achievement-card-title">' + escapeHtml(item.title) + '</h4>' +
                  '<p class="achievement-card-desc">' + escapeHtml(item.description) + '</p>' +
                '</article>' +
              '</div>'
            );
          }).join('');

          var achievementsRow = achievementsTrack.closest('.row');
          if (achievementsRow) {
            achievementsRow.style.display = achievementsTrack.children.length ? '' : 'none';
          }

          if (typeof window.refreshAchievementsCarousel === 'function') {
            window.refreshAchievementsCarousel();
          }
        }
      }

      function renderExperience(experience) {
        var timeline = document.querySelector('[data-experience-list]');
        if (!timeline || !Array.isArray(experience)) {
          return;
        }

        timeline.innerHTML = experience.filter(function(job) {
          return job && (job.show_in_site ?? true) !== false;
        }).map(function(job) {
          if (!job) return '';

          var rolesHtml = (job.roles || []).map(function(role) {
            if (!role || !role.title) return '';

            var highlights = Array.isArray(role.highlights)
              ? '<ul>' + role.highlights.map(function(point) {
                  return '<li>' + point + '</li>';
                }).join('') + '</ul>'
              : '';

            return (
              '<div class="role-block">' +
                '<h5>' + role.title + (role.period ? ' · ' + role.period : '') + '</h5>' +
                highlights +
              '</div>'
            );
          }).join('');

          var techStack = Array.isArray(job.tech_stack) && job.tech_stack.length
            ? '<div class="tech-stack-badge"><strong>Tech Stack:</strong> ' + job.tech_stack.join(', ') + '</div>'
            : '';

          return (
            '<div class="timeline-item">' +
              '<div class="timeline-year">' + (job.timeline_label || job.period || '') + '</div>' +
              '<div class="timeline-content">' +
                '<h3>' + (job.company || '') + '</h3>' +
                (job.location || job.period ? '<h4>' + [job.location, job.period].filter(Boolean).join(' | ') + '</h4>' : '') +
                rolesHtml +
                techStack +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      function parseYoutubeId(url) {
        if (!url || typeof url !== 'string') {
          return '';
        }
        var match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
        return match ? match[1] : '';
      }

      function resolveMediaUrl(url) {
        if (!url || typeof url !== 'string') {
          return '';
        }
        if (/^https?:\/\//i.test(url)) {
          return url;
        }
        var apiBase = (window.__RESUME_API_BASE_URL__ || 'https://api.waldo.panozo.info').replace(/\/$/, '');
        return url.charAt(0) === '/' ? apiBase + url : apiBase + '/' + url;
      }

      /**
       * Applies optional site_media from GET /resume (managed in resume-api /manage/).
       * Falls back to static assets in index.html when fields are empty or API is down.
       */
      function applySiteMedia(siteMedia) {
        if (!siteMedia || typeof siteMedia !== 'object') {
          return;
        }

        var hero = siteMedia.hero_avatar || {};
        var heroPrimary = resolveMediaUrl(String(hero.url || '').trim());
        var heroFallback = resolveMediaUrl(String(hero.fallback_url || '').trim());
        if (heroPrimary || heroFallback) {
          var heroPicture = document.querySelector('.hero-photo picture');
          if (heroPicture) {
            var webpSource = heroPicture.querySelector('source[type="image/webp"]');
            var heroImg = heroPicture.querySelector('img');
            if (webpSource && heroPrimary) {
              webpSource.srcset = heroPrimary;
            }
            if (heroImg) {
              heroImg.src = heroFallback || heroPrimary || heroImg.getAttribute('src');
            }
          }
        }

        var aboutUrl = resolveMediaUrl(String((siteMedia.about_photo || {}).url || '').trim());
        if (aboutUrl) {
          var aboutImg = document.querySelector('.about-photo');
          if (aboutImg) {
            aboutImg.src = aboutUrl;
          }
        }

        var placeholderUrl = resolveMediaUrl(String((siteMedia.portfolio_placeholder || {}).url || '').trim());
        if (placeholderUrl) {
          PORTFOLIO_NO_IMAGE = placeholderUrl;
        }
      }

      function renderAwardMedia(media) {
        if (!media || typeof media !== 'object') {
          return '';
        }

        var type = (media.type || '').toLowerCase();
        var url = resolveMediaUrl(media.url || '');
        if (!url) {
          return '';
        }

        if (type === 'youtube') {
          var videoId = parseYoutubeId(url);
          if (!videoId) {
            return (
              '<div class="award-media">' +
                '<a href="' + url + '" target="_blank" rel="noopener" class="award-media-link">Watch on YouTube</a>' +
              '</div>'
            );
          }
          return (
            '<div class="award-media award-media-video">' +
              '<iframe src="https://www.youtube.com/embed/' + videoId + '" title="Award video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
            '</div>'
          );
        }

        if (type === 'image') {
          return (
            '<div class="award-media award-media-image">' +
              '<img src="' + url + '" alt="Award media" loading="lazy" />' +
            '</div>'
          );
        }

        if (type === 'pdf' || type === 'file') {
          return (
            '<div class="award-media">' +
              '<a href="' + url + '" target="_blank" rel="noopener" class="award-media-link"><i class="fa fa-file-pdf-o"></i> View certificate / document</a>' +
            '</div>'
          );
        }

        return (
          '<div class="award-media">' +
            '<a href="' + url + '" target="_blank" rel="noopener" class="award-media-link">View media</a>' +
          '</div>'
        );
      }

      function awardKindLabel(kind) {
        var labels = {
          hackathon: 'Hackathon',
          recognition: 'Recognition',
          award: 'Award',
        };
        return labels[(kind || '').toLowerCase()] || 'Recognition';
      }

      function renderAwards(awards) {
        var container = document.querySelector('[data-awards-list]');
        if (!container || !Array.isArray(awards)) {
          return;
        }

        var items = awards.filter(function(item) {
          return item && item.title && (item.show_in_site ?? true) !== false;
        });
        if (!items.length) {
          container.innerHTML = '';
          var emptySection = container.closest('.section');
          if (emptySection) {
            emptySection.classList.add('is-hidden');
          }
          return;
        }

        var awardsSection = container.closest('.section');
        if (awardsSection) {
          awardsSection.classList.remove('is-hidden');
        }
        container.innerHTML = items.map(function(award) {
          var metaParts = [
            awardKindLabel(award.kind),
            award.organization || '',
            award.year || '',
          ].filter(Boolean);

          var recognition = award.recognition_from
            ? '<p class="award-recognition"><i class="fa fa-certificate"></i> ' + award.recognition_from + '</p>'
            : '';

          var description = award.description
            ? '<p class="award-description">' + award.description + '</p>'
            : '';

          var externalLink = award.link
            ? '<a href="' + award.link + '" target="_blank" rel="noopener" class="award-external-link">Learn more</a>'
            : '';

          return (
            '<article class="award-card">' +
              '<div class="award-card-header">' +
                '<span class="award-kind">' + awardKindLabel(award.kind) + '</span>' +
                '<h3 class="award-title">' + award.title + '</h3>' +
                (metaParts.length > 1 ? '<p class="award-meta">' + metaParts.slice(1).join(' · ') + '</p>' : '') +
                recognition +
              '</div>' +
              '<div class="award-card-body">' +
                description +
                renderAwardMedia(award.media) +
                externalLink +
              '</div>' +
            '</article>'
          );
        }).join('');
      }

      function capitalize(text) {
        if (typeof text !== 'string') return text;
        return text.charAt(0).toUpperCase() + text.slice(1);
      }

      function buildSkillLines(skillGroup) {
        if (!skillGroup || typeof skillGroup !== 'object') return '';

        return Object.keys(skillGroup).map(function(level) {
          var entries = skillGroup[level];
          if (!Array.isArray(entries) || !entries.length) {
            return '';
          }

          var label = capitalize(level.replace(/_/g, ' '));
          return '<li><strong>' + label + ':</strong> ' + entries.join(', ') + '</li>';
        }).join('');
      }

      function renderSkillColumns(keys, skills, columnClass) {
        return keys.map(function(key) {
          var data = skills[key];
          if (!data) return '';

          var meta = SKILL_CARD_META[key] || { title: capitalize(key.replace(/_/g, ' ')), icon: 'fa fa-cogs' };
          var listItems = buildSkillLines(data);
          if (!listItems) return '';

          return (
            '<div class="' + columnClass + '">' +
              '<div class="skill-category">' +
                '<div class="skill-icon"><i class="' + meta.icon + '"></i></div>' +
                '<h3>' + meta.title + '</h3>' +
                '<ul class="skill-list">' + listItems + '</ul>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      function renderSkills(skills) {
        if (!skills || typeof skills !== 'object') {
          return;
        }

        var primaryRow = document.querySelector('[data-skills-primary]');
        if (primaryRow) {
          primaryRow.innerHTML = renderSkillColumns(
            ['programming_languages', 'frameworks', 'databases'],
            skills,
            'col-lg-4 col-md-6'
          );
        }

        var secondaryRow = document.querySelector('[data-skills-secondary]');
        if (secondaryRow) {
          secondaryRow.innerHTML = renderSkillColumns(
            ['project_management', 'languages'],
            skills,
            'col-lg-6 col-md-6'
          );
        }

        var additionalWrapper = document.querySelector('[data-skills-additional]');
        if (additionalWrapper && skills.additional) {
          function normalizeAdditionalEntry(entry) {
            if (Array.isArray(entry)) {
              return { icon: 'fa fa-cogs', items: entry };
            }
            if (entry && typeof entry === 'object') {
              return {
                icon: typeof entry.icon === 'string' && entry.icon.trim() !== '' ? entry.icon.trim() : 'fa fa-cogs',
                items: Array.isArray(entry.items) ? entry.items : [],
              };
            }
            return { icon: 'fa fa-cogs', items: [] };
          }

          var additionalHtml = Object.keys(skills.additional).map(function(name) {
            var normalized = normalizeAdditionalEntry(skills.additional[name]);
            if (!normalized.items.length) return '';

            return (
              '<div class="tech-grid__item">' +
                '<div class="tech-item">' +
                  '<i class="' + escapeHtml(normalized.icon) + '"></i>' +
                  '<h4>' + escapeHtml(name) + '</h4>' +
                  '<p>' + escapeHtml(normalized.items.join(', ')) + '</p>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          additionalWrapper.innerHTML = '<h3 class="text-center mb-40">Additional Technologies</h3><div class="tech-grid">' + additionalHtml + '</div>';
        }
      }

      function renderEducation(education) {
        var timeline = document.querySelector('[data-education-list]');
        if (!timeline || !Array.isArray(education)) {
          return;
        }

        timeline.innerHTML = education.map(function(entry) {
          if (!entry) return '';

          return (
            '<div class="education-item">' +
              '<div class="education-year">' + (entry.status || '') + '</div>' +
              '<div class="education-content">' +
                '<h3>' + (entry.title || '') + '</h3>' +
                '<h4>' + (entry.institution || '') + '</h4>' +
                (entry.notes ? '<p>' + entry.notes + '</p>' : '') +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      function renderPortfolio(portfolio) {
        var track = document.querySelector('[data-portfolio-track]');
        if (!track || !Array.isArray(portfolio)) {
          return;
        }

        track.innerHTML = portfolio.map(function(item) {
          if (!item) return '';

          var tags = Array.isArray(item.tags)
            ? item.tags.map(function(tag) {
                return '<span class="tag">' + tag + '</span>';
              }).join('')
            : '';

          var links = [];
          var imageSrc = portfolioImageSrc(item);
          var isPlaceholder = !hasCustomPortfolioImage(item);

          // Lightbox only for registered preview images (not the shared placeholder)
          if (hasCustomPortfolioImage(item)) {
            links.push('<a href="' + imageSrc + '" class="portfolio-link portfolio-lightbox-link" data-lightbox-src="' + imageSrc + '" aria-label="Open preview image for ' + escapeHtml(item.title || 'portfolio item') + '"><i class="fa fa-search"></i></a>');
          }
          // Add external link icon if link exists
          if (item.link) {
            links.push('<a href="' + item.link + '" target="_blank" rel="noopener" class="portfolio-link" aria-label="Open external link for ' + escapeHtml(item.title || 'portfolio item') + '" onclick="event.stopPropagation();"><i class="fa fa-external-link"></i></a>');
          }

          return (
            '<div class="portfolio-slide">' +
              '<div class="portfolio-card">' +
                '<div class="portfolio-image' + (isPlaceholder ? ' portfolio-image--placeholder' : '') + '">' +
                  '<img src="' + imageSrc + '" alt="' + escapeHtml(item.title || 'Portfolio item') + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + PORTFOLIO_NO_IMAGE + '\';var p=this.parentElement;if(p){p.classList.add(\'portfolio-image--placeholder\');}">' +
                  (links.length ? '<div class="portfolio-overlay"><div class="portfolio-links">' + links.join('') + '</div></div>' : '') +
                '</div>' +
                '<div class="portfolio-content">' +
                  '<h3>' + (item.title || '') + '</h3>' +
                  '<p>' + (item.description || '') + '</p>' +
                  '<div class="portfolio-tags">' + tags + '</div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');

        // Add click handlers for lightbox links after rendering
        track.querySelectorAll('.portfolio-lightbox-link').forEach(function(link) {
          link.addEventListener('click', function(e) {
            e.preventDefault();
            var imgSrc = this.getAttribute('data-lightbox-src');
            openLightbox(imgSrc);
          });
        });
      }

      function openLightbox(imgSrc) {
        // Create lightbox overlay
        var lightbox = document.createElement('div');
        lightbox.className = 'lightbox-overlay';
        lightbox.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.9); z-index: 10000; display: flex; align-items: center; justify-content: center; cursor: pointer;';
        
        var lightboxImg = document.createElement('img');
        lightboxImg.src = imgSrc;
        lightboxImg.className = 'lightbox-image';
        lightboxImg.style.cssText = 'max-width: 90%; max-height: 90%; object-fit: contain; border-radius: 8px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);';
        
        var lightboxClose = document.createElement('span');
        lightboxClose.className = 'lightbox-close';
        lightboxClose.innerHTML = '&times;';
        lightboxClose.style.cssText = 'position: absolute; top: 20px; right: 30px; color: white; font-size: 40px; font-weight: bold; cursor: pointer; z-index: 10001; line-height: 1;';
        
        lightbox.appendChild(lightboxImg);
        lightbox.appendChild(lightboxClose);
        document.body.appendChild(lightbox);
        document.body.style.overflow = 'hidden';
        
        // Close on click (overlay or close button)
        function closeLightbox() {
          lightbox.style.opacity = '0';
          setTimeout(function() {
            lightbox.remove();
            document.body.style.overflow = 'auto';
          }, 300);
        }
        
        lightboxClose.addEventListener('click', function(e) {
          e.stopPropagation();
          closeLightbox();
        });
        
        lightbox.addEventListener('click', function(e) {
          if (e.target === lightbox) {
            closeLightbox();
          }
        });
        
        // Close on ESC key
        function handleEsc(e) {
          if (e.key === 'Escape') {
            closeLightbox();
            document.removeEventListener('keydown', handleEsc);
          }
        }
        document.addEventListener('keydown', handleEsc);
        
        // Fade in
        setTimeout(function() {
          lightbox.style.opacity = '1';
          lightbox.style.transition = 'opacity 0.3s ease';
        }, 10);
      }

      function sanitizeWhatsapp(number) {
        if (typeof number !== 'string') return null;
        return number.replace(/[^\d]/g, '');
      }

      function renderContact(contact, profile) {
        var grid = document.querySelector('[data-contact-grid]');
        if (!grid || !contact) {
          return;
        }

        var cards = [];
        if (contact.email) {
          cards.push({
            icon: 'fa fa-envelope',
            title: 'Email',
            content: '<a href="mailto:' + contact.email + '">' + contact.email + '</a>',
          });
        }

        if (contact.whatsapp_bolivia) {
          var boliviaNumber = sanitizeWhatsapp(contact.whatsapp_bolivia);
          var boliviaContent = boliviaNumber
            ? '<a href="https://wa.me/' + boliviaNumber + '" target="_blank">' + contact.whatsapp_bolivia + '</a>'
            : contact.whatsapp_bolivia;
          cards.push({
            icon: 'fa fa-whatsapp',
            title: 'WhatsApp Bolivia',
            content: boliviaContent,
          });
        }

        if (contact.whatsapp_paraguay) {
          var paraguayNumber = sanitizeWhatsapp(contact.whatsapp_paraguay);
          var paraguayContent = paraguayNumber
            ? '<a href="https://wa.me/' + paraguayNumber + '" target="_blank">' + contact.whatsapp_paraguay + '</a>'
            : contact.whatsapp_paraguay;
          cards.push({
            icon: 'fa fa-whatsapp',
            title: 'WhatsApp Paraguay',
            content: paraguayContent,
          });
        }

        if (contact.location || contact.timezone) {
          cards.push({
            icon: 'fa fa-map-marker',
            title: 'Location',
            content: (contact.location || '') + (contact.timezone ? '<br>(' + contact.timezone + ')' : ''),
          });
        }

        if (profile && Array.isArray(profile.availability) && profile.availability.length) {
          cards.push({
            icon: 'fa fa-globe',
            title: 'Availability',
            content: profile.availability.join('<br>'),
          });
        }

        grid.innerHTML = cards.map(function(card) {
          if (!card.content) return '';

          return (
            '<div class="contact-card' + (card.icon === 'fa fa-envelope' ? ' contact-card--accent' : '') + '">' +
              '<div class="contact-icon"><i class="' + card.icon + '"></i></div>' +
              '<h3>' + card.title + '</h3>' +
              '<p>' + card.content + '</p>' +
            '</div>'
          );
        }).join('');
      }

      function renderSocial(social) {
        var container = document.querySelector('[data-social-links]');
        if (!container || !Array.isArray(social)) {
          return;
        }

        container.innerHTML = social.map(function(item) {
          if (!item || !item.url) return '';

          var iconKey = item.platform ? item.platform.toLowerCase() : '';
          var icon = SOCIAL_ICONS[iconKey] || 'fa fa-globe';

          return (
            '<a href="' + item.url + '" target="_blank" rel="noopener" class="social-icon" title="' + (item.platform || 'Social') + '" aria-label="' + escapeHtml(item.platform || 'Social profile') + '">' +
              '<i class="' + icon + '"></i>' +
            '</a>'
          );
        }).join('');
      }

      function formatDevStatsAccountLabel(username, statusInfo) {
        var platform = (statusInfo && statusInfo.platform) || '';
        if (username.indexOf('gitlab:') === 0) {
          return 'GitLab @' + username.slice(7);
        }
        if (platform === 'gitlab') {
          return 'GitLab @' + username;
        }
        return 'GitHub @' + username;
      }

      function getDevStatsUserMetrics(username, metricsByUser) {
        if (!metricsByUser || typeof metricsByUser !== 'object') {
          return null;
        }
        if (metricsByUser[username]) {
          return metricsByUser[username];
        }
        return null;
      }

      function buildDevStatsSyncNotes(stats) {
        if (!stats || stats.metrics_status === 'ok') {
          return '';
        }

        var notes = [];
        var windowDays = Number(stats.window_days || 90);
        var metricsByUser = stats.metrics_by_user || {};
        var githubUsers = Array.isArray(stats.usernames) ? stats.usernames.length : 0;
        var scanned = Number(stats.repos_scanned || 0);

        if (githubUsers > 0 && scanned > 0 && scanned <= githubUsers * 200) {
          notes.push('Each GitHub profile sync is capped at about 200 repositories in the Resume API; additional repos are not included until that limit is raised server-side.');
        }

        var errors = Array.isArray(stats.errors) ? stats.errors : [];
        var seenMessages = {};
        errors.forEach(function(errorItem) {
          var message = String((errorItem && errorItem.message) || '').trim();
          if (!message || seenMessages[message]) {
            return;
          }
          seenMessages[message] = true;
          notes.push(message);
        });

        Object.keys(metricsByUser).forEach(function(username) {
          var mergedWindow = Number((metricsByUser[username] || {}).merged_prs_last_window || 0);
          var statusInfo = (stats.metrics_status_by_user || {})[username] || {};
          if (statusInfo.status !== 'ok' && mergedWindow === 0 && String((metricsByUser[username] || {}).platform || '') === 'github') {
            notes.push('Merged PR counts for @' + username + ' may be missing from the last ' + windowDays + '-day sync even though lifetime totals still include cached history.');
          }
        });

        var uniqueNotes = [];
        var seen = {};
        notes.forEach(function(note) {
          if (!seen[note]) {
            seen[note] = true;
            uniqueNotes.push(note);
          }
        });

        if (!uniqueNotes.length) {
          return '';
        }

        return (
          '<div class="devstats-sync-notes" role="note">' +
            '<p class="devstats-sync-notes-title">Coverage notes</p>' +
            '<ul>' + uniqueNotes.map(function(note) {
              return '<li>' + escapeHtml(note) + '</li>';
            }).join('') + '</ul>' +
          '</div>'
        );
      }

      function renderDevStats(stats) {
        var cardsContainer = document.querySelector('[data-dev-stats-cards]');
        var metaContainer = document.querySelector('[data-dev-stats-meta]');
        var languagesContainer = document.querySelector('[data-dev-stats-languages]');
        var usersContainer = document.querySelector('[data-dev-stats-users]');
        var topReposContainer = document.querySelector('[data-dev-stats-top-repos]');
        var commitsChartContainer = document.querySelector('[data-dev-stats-commits-chart]');

        if (!cardsContainer || !metaContainer || !languagesContainer || !usersContainer || !topReposContainer || !commitsChartContainer) {
          return;
        }

        if (!stats || stats.status === 'unavailable') {
          metaContainer.innerHTML = '<span class="dev-stats-badge dev-stats-badge--warn">Stats unavailable</span>';
          languagesContainer.innerHTML = '<p class="devstats-empty">No language data available yet.</p>';
          usersContainer.innerHTML = '<p class="devstats-empty">No user status available yet.</p>';
          topReposContainer.innerHTML = '<p class="devstats-empty">No anonymized repo references available yet.</p>';
          commitsChartContainer.innerHTML = '<p class="devstats-empty">No commits timeline available yet.</p>';
          return;
        }

        var metrics = stats.metrics || {};
        var windowDays = Number(stats.window_days || 90);
        var totalCommitsTracked = Number(metrics.commits_total_tracked || 0);
        var totalCommitsWindow = Number(metrics.commits_last_window || 0);
        var mergedPrsWindow = Number(metrics.merged_prs_last_window || 0);
        var mergedPrsTracked = Number(metrics.merged_prs_total_tracked || mergedPrsWindow || 0);
        var reposScanned = Number(stats.repos_scanned || 0);
        var privateReposScanned = Number(stats.private_repos_scanned || 0);
        var metricsByUser = stats.metrics_by_user || {};
        var generatedAt = stats.generated_at ? new Date(stats.generated_at) : null;
        var trackingStartedAt = stats.tracking_started_at ? new Date(stats.tracking_started_at) : null;
        var generatedAtText = generatedAt && !isNaN(generatedAt.getTime())
          ? generatedAt.toLocaleString()
          : 'Unknown';
        var trackingStartedText = trackingStartedAt && !isNaN(trackingStartedAt.getTime())
          ? trackingStartedAt.toLocaleDateString()
          : '';
        var globalStatus = stats.metrics_status || 'ok';
        var statusClass = globalStatus === 'ok' ? 'dev-stats-badge--ok' : 'dev-stats-badge--warn';
        var sourceLabel = stats.source ? String(stats.source).replace(/\+/g, ' + ') : 'GitHub';

        metaContainer.innerHTML =
          '<span class="dev-stats-badge ' + statusClass + '">Status: ' + escapeHtml(globalStatus.toUpperCase()) + '</span>' +
          '<span class="dev-stats-updated">Updated: ' + escapeHtml(generatedAtText) + '</span>' +
          '<span class="dev-stats-updated">Sources: ' + escapeHtml(sourceLabel) + '</span>' +
          (trackingStartedText
            ? '<span class="dev-stats-updated">Tracking since: ' + escapeHtml(trackingStartedText) + '</span>'
            : '') +
          buildDevStatsSyncNotes(stats);

        var reposNote = privateReposScanned > 0
          ? privateReposScanned + ' private repos included'
          : 'Public and private repos when token scopes allow';
        cardsContainer.innerHTML =
          '<div class="col-lg-4 col-md-6"><div class="devstats-card"><h3>Recent commits</h3><p class="devstats-value">' + totalCommitsWindow + '</p><p class="devstats-card-note">Last ' + windowDays + ' days · Lifetime tracked: ' + totalCommitsTracked + '</p></div></div>' +
          '<div class="col-lg-4 col-md-6"><div class="devstats-card"><h3>Recent merged PRs</h3><p class="devstats-value">' + mergedPrsWindow + '</p><p class="devstats-card-note">Last ' + windowDays + ' days · Lifetime tracked: ' + mergedPrsTracked + '</p></div></div>' +
          '<div class="col-lg-4 col-md-6"><div class="devstats-card"><h3>Repos scanned</h3><p class="devstats-value">' + reposScanned + '</p><p class="devstats-card-note">' + escapeHtml(reposNote) + '</p></div></div>';

        var languages = metrics.languages_by_bytes || {};
        var languageEntries = Object.keys(languages).map(function(name) {
          return { name: name, bytes: Number(languages[name] || 0) };
        }).sort(function(a, b) {
          return b.bytes - a.bytes;
        }).slice(0, 8);

        var totalBytes = languageEntries.reduce(function(sum, item) {
          return sum + item.bytes;
        }, 0);

        if (!languageEntries.length || totalBytes === 0) {
          languagesContainer.innerHTML = '<p class="devstats-empty">No language data available.</p>';
        } else {
          var palette = ['#1d4ed8', '#0ea5e9', '#14b8a6', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#22c55e'];
          var cumulative = 0;
          var segments = languageEntries.map(function(item, idx) {
            var pct = Math.max(1, Math.round((item.bytes / totalBytes) * 100));
            var start = cumulative;
            cumulative += pct;
            var end = cumulative;
            var color = palette[idx % palette.length];
            return {
              name: item.name,
              pct: pct,
              color: color,
              start: start,
              end: end,
            };
          });

          var gradient = segments.map(function(seg) {
            return seg.color + ' ' + seg.start + '% ' + seg.end + '%';
          }).join(', ');

          var legend = segments.map(function(seg) {
            var pctHtml = hasActiveVariant
              ? ''
              : '<strong class="devstats-lang-legend-pct">' + seg.pct + '%</strong>';
            return (
              '<div class="devstats-lang-legend-item">' +
                '<span class="devstats-lang-legend-dot" style="background:' + seg.color + ';"></span>' +
                '<span class="devstats-lang-legend-name">' + escapeHtml(seg.name) + '</span>' +
                pctHtml +
              '</div>'
            );
          }).join('');

          languagesContainer.innerHTML =
            '<div class="devstats-lang-pie-wrap">' +
              '<div class="devstats-lang-pie" role="img" style="background:conic-gradient(' + gradient + ');" aria-label="Language distribution pie chart"></div>' +
              '<div class="devstats-lang-legend">' + legend + '</div>' +
            '</div>';
        }

        var userStatuses = stats.metrics_status_by_user || {};
        var usernames = Object.keys(userStatuses);
        if (!usernames.length) {
          usersContainer.innerHTML = '<p class="devstats-empty">No user statuses available.</p>';
        } else {
          usersContainer.innerHTML = usernames.map(function(username) {
            var statusInfo = userStatuses[username] || {};
            var userStatus = statusInfo.status || 'ok';
            var userErrors = Number(statusInfo.error_count || 0);
            var userStatusClass = userStatus === 'ok' ? 'devstats-user--ok' : (userStatus === 'error' ? 'devstats-user--error' : 'devstats-user--partial');
            var displayName = formatDevStatsAccountLabel(username, statusInfo);
            var userMetrics = getDevStatsUserMetrics(username, metricsByUser) || {};
            var userRepos = Number(userMetrics.repos_scanned || 0);
            var userCommitsWindow = Number(userMetrics.commits_last_window || 0);
            var userMergedWindow = Number(userMetrics.merged_prs_last_window || 0);
            var detailParts = [];
            if (userRepos) {
              detailParts.push(userRepos + ' repos');
            }
            if (userCommitsWindow) {
              detailParts.push(userCommitsWindow + ' commits (' + windowDays + 'd)');
            }
            if (userMergedWindow) {
              detailParts.push(userMergedWindow + ' merged PRs (' + windowDays + 'd)');
            }
            var detailHtml = detailParts.length
              ? '<span class="devstats-user-detail">' + escapeHtml(detailParts.join(' · ')) + '</span>'
              : '';
            return (
              '<div class="devstats-user ' + userStatusClass + '">' +
                '<div class="devstats-user-main">' +
                  '<span class="devstats-user-name">' + escapeHtml(displayName) + '</span>' +
                  detailHtml +
                '</div>' +
                '<span class="devstats-user-state">' + escapeHtml(userStatus) + (userErrors ? ' (' + userErrors + ' errors)' : '') + '</span>' +
              '</div>'
            );
          }).join('');
        }

        var topRepos = Array.isArray(metrics.top_repos_recent) ? metrics.top_repos_recent.slice() : [];
        var recentActivity = Array.isArray(stats.recent_activity) ? stats.recent_activity : [];
        if (!topRepos.length && recentActivity.length) {
          topRepos = recentActivity.map(function(activityItem, index) {
            return {
              repo_ref: String((activityItem && activityItem.repo_ref) || ('Activity ' + (index + 1))),
              commits_last_window: 0,
              activity_type: String((activityItem && activityItem.type) || ''),
            };
          });
        }
        if (!topRepos.length) {
          var topReposMessage = globalStatus === 'partial'
            ? 'No anonymized repo references in the latest sync. Commit totals and languages may still use cached Resume API data; check coverage notes above.'
            : 'No anonymized repo references available.';
          topReposContainer.innerHTML = '<p class="devstats-empty">' + escapeHtml(topReposMessage) + '</p>';
        } else {
          var maxTopRepoCommits = topRepos.reduce(function(max, repoItem) {
            var commits = Number((repoItem || {}).commits_last_window || 0);
            return commits > max ? commits : max;
          }, 0);

          topReposContainer.innerHTML = topRepos.map(function(repoItem, index) {
            var rawRepoRef = String(repoItem.repo_ref || ('Repo ' + (index + 1)));
            var cleanedRepoRef = rawRepoRef;
            var match = rawRepoRef.match(/^Repo\s+\d+\s+\((.*)\)$/i);
            if (match && match[1]) {
              cleanedRepoRef = match[1];
            }
            cleanedRepoRef = cleanedRepoRef.replace(/^Repo\s+\d+\s*-\s*/i, '').trim();
            var repoRef = escapeHtml(cleanedRepoRef || rawRepoRef);
            var repoCommits = Number(repoItem.commits_last_window || 0);
            var activityType = String(repoItem.activity_type || '').trim();
            var pct = maxTopRepoCommits > 0 ? Math.max(4, Math.round((repoCommits / maxTopRepoCommits) * 100)) : 0;
            var valueHtml = repoCommits > 0
              ? '<strong class="devstats-top-repo-value">' + repoCommits + ' commits</strong>'
              : (activityType
                ? '<strong class="devstats-top-repo-value">' + escapeHtml(activityType) + '</strong>'
                : '');
            var barHtml = repoCommits > 0
              ? '<div class="devstats-top-repo-bar"><span style="width:' + pct + '%;"></span></div>'
              : '';
            return (
              '<div class="devstats-top-repo">' +
                '<div class="devstats-top-repo-head">' +
                  '<span class="devstats-top-repo-ref">' + repoRef + '</span>' +
                  valueHtml +
                '</div>' +
                barHtml +
              '</div>'
            );
          }).join('');
        }

        var commitsByDay = metrics.commits_by_day || {};
        var trendBuckets = {
          byYear: metrics.commits_by_year || {},
          byMonth: metrics.commits_by_month || {},
        };
        renderCommitsTrendChart(commitsChartContainer, commitsByDay, stats.tracking_started_at || '', trendBuckets);
      }

      function renderOssContributions(payload) {
        var tableContainer = document.querySelector('[data-oss-contributions-table]');
        if (!tableContainer) {
          return;
        }

        if (!payload || payload.status === 'unavailable') {
          tableContainer.innerHTML = '<p class="devstats-empty">No open-source contributions available yet.</p>';
          return;
        }

        var pullRequests = Array.isArray(payload.pull_requests) ? payload.pull_requests : [];
        if (!pullRequests.length) {
          tableContainer.innerHTML = '<p class="devstats-empty">No merged pull requests to public third-party repositories found.</p>';
          return;
        }

        var rows = pullRequests.map(function(item) {
          var project = String(item.project || '');
          var projectUrl = String(item.project_url || ('https://github.com/' + project));
          var prNumber = Number(item.pr_number || 0);
          var prUrl = String(item.url || (projectUrl + '/pull/' + prNumber));
          var title = String(item.title || '');
          var mergedAt = item.merged_at ? new Date(item.merged_at) : null;
          var mergedText = mergedAt && !isNaN(mergedAt.getTime())
            ? mergedAt.toLocaleDateString()
            : '—';

          return (
            '<tr>' +
              '<td class="devstats-oss-project"><a href="' + escapeHtml(projectUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(project) + '</a></td>' +
              '<td><a href="' + escapeHtml(prUrl) + '" target="_blank" rel="noopener noreferrer">#' + prNumber + '</a></td>' +
              '<td class="devstats-oss-title">' + escapeHtml(title) + '</td>' +
              '<td>' + escapeHtml(mergedText) + '</td>' +
            '</tr>'
          );
        }).join('');

        tableContainer.innerHTML =
          '<div class="devstats-oss-table-wrap">' +
            '<table class="devstats-oss-table">' +
              '<thead><tr><th>Project</th><th>PR</th><th>Title</th><th>Merged</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
      }

      function trendItemsFromPrecomputed(precomputed, granularity) {
        if (!precomputed || typeof precomputed !== 'object') {
          return null;
        }

        var map = granularity === 'year' ? precomputed.byYear : (granularity === 'month' ? precomputed.byMonth : null);
        if (!map || typeof map !== 'object') {
          return null;
        }

        var keys = Object.keys(map).filter(function(key) {
          return Number(map[key] || 0) > 0;
        }).sort();

        if (!keys.length) {
          return null;
        }

        return keys.map(function(key) {
          var label = key;
          if (granularity === 'month') {
            var parts = key.split('-');
            if (parts.length >= 2) {
              label = parts[1] + '/' + parts[0];
            }
          }
          return {
            key: key,
            label: label,
            value: Number(map[key] || 0),
          };
        });
      }

      function aggregateCommitsTrend(commitsByDay, granularity, precomputed) {
        var fromApi = trendItemsFromPrecomputed(precomputed, granularity);
        if (fromApi && fromApi.length) {
          if (granularity === 'month') {
            return fromApi.slice(-18);
          }
          return fromApi;
        }

        var buckets = {};
        Object.keys(commitsByDay).forEach(function(dayKey) {
          var count = Number(commitsByDay[dayKey] || 0);
          if (!count) {
            return;
          }

          var match = String(dayKey).match(/^(\d{4})-(\d{2})-(\d{2})$/);
          if (!match) {
            return;
          }

          var year = match[1];
          var month = match[2];
          var day = match[3];
          var bucketKey = '';
          var label = '';

          if (granularity === 'year') {
            bucketKey = year;
            label = year;
          } else if (granularity === 'month') {
            bucketKey = year + '-' + month;
            label = month + '/' + year;
          } else {
            var date = new Date(year + '-' + month + '-' + day + 'T00:00:00');
            if (isNaN(date.getTime())) {
              return;
            }
            var dayOfWeek = date.getDay();
            var mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            date.setDate(date.getDate() + mondayOffset);
            var weekYear = String(date.getFullYear());
            var weekMonth = String(date.getMonth() + 1).padStart(2, '0');
            var weekDay = String(date.getDate()).padStart(2, '0');
            bucketKey = weekYear + '-' + weekMonth + '-' + weekDay;
            label = weekMonth + '/' + weekDay;
          }

          buckets[bucketKey] = (buckets[bucketKey] || 0) + count;
        });

        var items = Object.keys(buckets).sort().map(function(key) {
          var itemLabel = key;
          if (granularity === 'year') {
            itemLabel = key;
          } else if (granularity === 'month') {
            var monthParts = key.split('-');
            itemLabel = monthParts[1] + '/' + monthParts[0];
          } else {
            var weekParts = key.split('-');
            itemLabel = weekParts[1] + '/' + weekParts[2];
          }
          return {
            key: key,
            label: itemLabel,
            value: Number(buckets[key] || 0),
          };
        });

        if (granularity === 'week') {
          return items.slice(-16);
        }
        if (granularity === 'month') {
          return items.slice(-18);
        }
        return items;
      }

      function renderCommitsTrendChart(container, commitsByDay, trackingStartedAt, precomputed) {
        if (!container) {
          return;
        }

        var defaultGranularity = 'week';
        container.dataset.trendGranularity = defaultGranularity;
        container.dataset.trackingStartedAt = trackingStartedAt || '';

        function paintChart(granularity) {
          var items = aggregateCommitsTrend(commitsByDay, granularity, precomputed);
          var maxCommits = items.reduce(function(max, item) {
            return item.value > max ? item.value : max;
          }, 0);

          if (!items.length || maxCommits === 0) {
            container.innerHTML = '<p class="devstats-empty">No commits registered yet.</p>';
            return;
          }

          var yTicks = [1, 0.75, 0.5, 0.25].map(function(ratio) {
            return Math.ceil(maxCommits * ratio);
          });
          yTicks = Array.from(new Set(yTicks)).sort(function(a, b) { return b - a; });

          var granularityLabels = {
            year: 'Yearly',
            month: 'Monthly',
            week: 'Weekly',
          };

          var controlsHtml = ['year', 'month', 'week'].map(function(mode) {
            var activeClass = mode === granularity ? ' is-active' : '';
            return '<button type="button" class="devstats-trend-btn' + activeClass + '" data-trend-granularity="' + mode + '">' + granularityLabels[mode] + '</button>';
          }).join('');

          var barsHtml = items.map(function(item, index) {
            var normalized = Math.sqrt(item.value / maxCommits);
            var barPct = Math.max(8, Math.round(normalized * 100));
            var detailLabel = granularity === 'year'
              ? 'Year ' + item.label
              : (granularity === 'month' ? 'Month ' + item.label : 'Week of ' + item.key);
            return (
              '<div class="devstats-commits-bar-col" data-trend-index="' + index + '">' +
                '<div class="devstats-commits-bar-value">' + item.value + '</div>' +
                '<div class="devstats-commits-bar-track">' +
                  '<div class="devstats-commits-bar" style="height:' + barPct + '%;" ' +
                    'data-trend-label="' + escapeHtml(detailLabel) + '" ' +
                    'data-trend-value="' + item.value + '" ' +
                    'role="img" aria-label="' + escapeHtml(detailLabel + ': ' + item.value + ' commits') + '"></div>' +
                '</div>' +
                '<div class="devstats-commits-label">' + escapeHtml(item.label) + '</div>' +
              '</div>'
            );
          }).join('');

          var trackingNote = trackingStartedAt
            ? '<span class="devstats-trend-note">Data since ' + escapeHtml(new Date(trackingStartedAt).toLocaleDateString()) + '</span>'
            : '';

          container.innerHTML =
            '<div class="devstats-trend-header">' +
              '<div class="devstats-trend-controls" role="tablist" aria-label="Commits trend granularity">' + controlsHtml + '</div>' +
              trackingNote +
            '</div>' +
            '<div class="devstats-trend-tooltip" aria-hidden="true"></div>' +
            '<div class="devstats-commits-chart-wrap">' +
              '<div class="devstats-commits-axis">' + yTicks.map(function(tick) {
                return '<span>' + tick + '</span>';
              }).join('') + '</div>' +
              '<div class="devstats-commits-plot">' +
                '<div class="devstats-commits-chart" style="--trend-columns:' + items.length + ';">' + barsHtml + '</div>' +
              '</div>' +
            '</div>';

          container.querySelectorAll('[data-trend-granularity]').forEach(function(button) {
            button.addEventListener('click', function() {
              var mode = button.getAttribute('data-trend-granularity') || 'year';
              container.dataset.trendGranularity = mode;
              paintChart(mode);
              bindCommitsTrendInteractivity(container);
            });
          });

          bindCommitsTrendInteractivity(container);
        }

        paintChart(defaultGranularity);
      }

      function bindCommitsTrendInteractivity(container) {
        var tooltip = container.querySelector('.devstats-trend-tooltip');
        if (!tooltip) {
          return;
        }

        container.querySelectorAll('.devstats-commits-bar').forEach(function(bar) {
          bar.addEventListener('mouseenter', function() {
            var label = bar.getAttribute('data-trend-label') || 'Commits';
            var value = bar.getAttribute('data-trend-value') || '0';
            tooltip.textContent = label + ': ' + value + ' commits';
            tooltip.classList.add('is-visible');
            bar.classList.add('is-highlighted');
          });

          bar.addEventListener('mousemove', function(event) {
            var parentRect = container.getBoundingClientRect();
            tooltip.style.left = (event.clientX - parentRect.left + 12) + 'px';
            tooltip.style.top = (event.clientY - parentRect.top - 36) + 'px';
          });

          bar.addEventListener('mouseleave', function() {
            tooltip.classList.remove('is-visible');
            bar.classList.remove('is-highlighted');
          });

          bar.addEventListener('focus', function() {
            var label = bar.getAttribute('data-trend-label') || 'Commits';
            var value = bar.getAttribute('data-trend-value') || '0';
            tooltip.textContent = label + ': ' + value + ' commits';
            tooltip.classList.add('is-visible');
            bar.classList.add('is-highlighted');
          });

          bar.addEventListener('blur', function() {
            tooltip.classList.remove('is-visible');
            bar.classList.remove('is-highlighted');
          });

          bar.setAttribute('tabindex', '0');
        });
      }

      function requestJson(url, options) {
        options = options || {};
        options.headers = options.headers || {};
        if (!options.headers['X-Resume-Client']) {
          options.headers['X-Resume-Client'] = 'site';
        }

        return fetch(url, options).then(function(response) {
          if (!response.ok) {
            throw new Error('Request to ' + url + ' failed with status ' + response.status);
          }
          return response.json();
        });
      }

      function captureVisitContext() {
        var context = {
          landing_url: window.location.href,
          referrer_url: document.referrer || '',
          utm_source: '',
          utm_medium: '',
          utm_campaign: '',
          utm_term: '',
          utm_content: '',
        };

        try {
          var landingUrl = new URL(window.location.href);
          context.utm_source = landingUrl.searchParams.get('utm_source') || '';
          context.utm_medium = landingUrl.searchParams.get('utm_medium') || '';
          context.utm_campaign = landingUrl.searchParams.get('utm_campaign') || '';
          context.utm_term = landingUrl.searchParams.get('utm_term') || '';
          context.utm_content = landingUrl.searchParams.get('utm_content') || '';
        } catch (error) {
          // ignore URL parsing errors
        }

        return context;
      }

      function getAnalyticsSessionId() {
        var storageKey = 'resume_analytics_session';
        try {
          var existing = sessionStorage.getItem(storageKey);
          if (existing) {
            return existing;
          }
          var generated = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
          sessionStorage.setItem(storageKey, generated);
          return generated;
        } catch (error) {
          return 'sess_' + Date.now();
        }
      }

      function buildAnalyticsPayload(eventType, variantMeta, extra) {
        variantMeta = variantMeta || {};
        extra = extra || {};
        var sessionId = getAnalyticsSessionId();

        return Object.assign({}, visitContext, extra, {
          event_type: eventType,
          event_id: eventType + '_' + sessionId,
          session_id: sessionId,
          pid: currentPid || variantMeta.pid || '',
          variant_name: variantMeta.name || '',
          visited_at: new Date().toISOString(),
          client_language: navigator.language || '',
          client_timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''),
          screen_width: window.screen ? window.screen.width : null,
          screen_height: window.screen ? window.screen.height : null,
          viewport_width: window.innerWidth || null,
          viewport_height: window.innerHeight || null,
        });
      }

      function forwardAnalyticsToGa4(payload) {
        if (typeof window.gtag !== 'function') {
          return;
        }

        try {
          var eventType = payload && payload.event_type;
          if (!eventType) {
            return;
          }

          var gaParams = {
            pid: payload.pid || '',
            variant_name: payload.variant_name || '',
          };

          if (eventType === 'page_view') {
            window.gtag('event', 'resume_page_view', gaParams);
            return;
          }

          if (eventType === 'pdf_click') {
            window.gtag('event', 'file_download', Object.assign({}, gaParams, {
              file_name: 'resume.pdf',
              link_url: window.location.href,
            }));
          }
        } catch (error) {
          // ignore GA4 errors
        }
      }

      function postAnalyticsEvent(payload) {
        try {
          fetch(apiBase + '/resume/analytics/event', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Resume-Client': 'site',
            },
            body: JSON.stringify(payload),
            keepalive: true,
          }).catch(function() {
            // analytics must never block UX
          });
        } catch (error) {
          // ignore analytics errors
        }

        forwardAnalyticsToGa4(payload);
      }

      function sendVariantAnalyticsPageView(variantMeta) {
        var sentKey = 'resume_analytics_page_view_sent';
        try {
          if (sessionStorage.getItem(sentKey) === '1') {
            return;
          }
          sessionStorage.setItem(sentKey, '1');
        } catch (error) {
          return;
        }

        postAnalyticsEvent(buildAnalyticsPayload('page_view', variantMeta));
      }

      function bindResumeDownloadAnalytics() {
        document.querySelectorAll('[data-resume-download]').forEach(function(link) {
          link.addEventListener('click', function() {
            postAnalyticsEvent(buildAnalyticsPayload('pdf_click', activeVariantMeta));
          });
        });
      }

      var GA4_SECTION_NAMES = {
        home: 'Hero',
        about: 'About',
        experience: 'Experience',
        awards: 'Awards',
        skills: 'Skills',
        'dev-stats': 'Dev Stats',
        education: 'Education',
        portfolio: 'Portfolio',
        contact: 'Contact',
        'oss-contributions': 'OSS Contributions',
      };

      function getGa4VariantParams() {
        return {
          pid: currentPid || activeVariantMeta.pid || '',
          variant_name: activeVariantMeta.name || '',
        };
      }

      function sendGa4Event(eventName, params, options) {
        if (typeof window.gtag !== 'function') {
          return;
        }

        try {
          var eventParams = Object.assign({}, getGa4VariantParams(), params || {});
          if (options && options.transport_type === 'beacon') {
            window.gtag('event', eventName, eventParams, { transport_type: 'beacon' });
          } else {
            window.gtag('event', eventName, eventParams);
          }
        } catch (error) {
          // ignore GA4 errors
        }
      }

      function getGa4SectionName(sectionId) {
        return GA4_SECTION_NAMES[sectionId] || sectionId || '';
      }

      function resolveGa4SectionContext(element) {
        if (!element || !element.closest) {
          return { section_id: '', section_name: '' };
        }

        var section = element.closest('section[id]');
        if (section && section.id) {
          return {
            section_id: section.id,
            section_name: getGa4SectionName(section.id),
          };
        }

        if (element.closest('#oss-contributions')) {
          return {
            section_id: 'oss-contributions',
            section_name: getGa4SectionName('oss-contributions'),
          };
        }

        return { section_id: '', section_name: '' };
      }

      function getGa4LinkLabel(link) {
        if (!link) {
          return '';
        }

        var label = (link.getAttribute('aria-label') || link.getAttribute('title') || '').trim();
        if (!label) {
          label = (link.textContent || '').replace(/\s+/g, ' ').trim();
        }

        return label.slice(0, 120);
      }

      function getGa4TrackedSections() {
        var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
        var ossPanel = document.getElementById('oss-contributions');
        if (ossPanel) {
          sections.push(ossPanel);
        }
        return sections;
      }

      function initGa4EngagementTracking() {
        if (typeof window.gtag !== 'function') {
          return;
        }

        var scrollThresholds = [25, 50, 75, 90, 100];
        var firedScrollDepths = {};
        var firedSectionViews = {};
        var visibleSections = {};
        var sectionEngagementSeconds = {};
        var engagementTicker = null;

        function markSectionVisible(sectionKey) {
          visibleSections[sectionKey] = true;
          if (!sectionEngagementSeconds[sectionKey]) {
            sectionEngagementSeconds[sectionKey] = 0;
          }
        }

        function markSectionHidden(sectionKey) {
          delete visibleSections[sectionKey];
        }

        function sectionKeyForElement(target) {
          if (!target || !target.id) {
            return '';
          }
          return target.id;
        }

        function tickSectionEngagement() {
          if (document.visibilityState !== 'visible') {
            return;
          }

          Object.keys(visibleSections).forEach(function(sectionKey) {
            if (!visibleSections[sectionKey]) {
              return;
            }
            sectionEngagementSeconds[sectionKey] = (sectionEngagementSeconds[sectionKey] || 0) + 1;
          });
        }

        function flushSectionEngagement(useBeacon) {
          var transport = useBeacon ? { transport_type: 'beacon' } : undefined;
          Object.keys(sectionEngagementSeconds).forEach(function(sectionKey) {
            var seconds = sectionEngagementSeconds[sectionKey] || 0;
            if (seconds < 1) {
              return;
            }

            sendGa4Event('section_engagement', {
              section_id: sectionKey,
              section_name: getGa4SectionName(sectionKey),
              engagement_time_sec: seconds,
            }, transport);

            sectionEngagementSeconds[sectionKey] = 0;
          });
        }

        var scrollDepthRaf = 0;
        function measureScrollDepth() {
          scrollDepthRaf = 0;
          var doc = document.documentElement;
          var scrollHeight = Math.max(doc.scrollHeight, doc.offsetHeight);
          var viewport = window.innerHeight || doc.clientHeight || 0;
          var maxScroll = Math.max(scrollHeight - viewport, 1);
          var scrolled = window.scrollY || doc.scrollTop || 0;
          var depthPercent = Math.min(100, Math.round(((scrolled + viewport) / scrollHeight) * 100));

          scrollThresholds.forEach(function(threshold) {
            if (depthPercent >= threshold && !firedScrollDepths[threshold]) {
              firedScrollDepths[threshold] = true;
              sendGa4Event('scroll_depth', { scroll_percent: threshold });
            }
          });
        }

        window.addEventListener('scroll', function() {
          if (!scrollDepthRaf) {
            scrollDepthRaf = window.requestAnimationFrame(measureScrollDepth);
          }
        }, { passive: true });
        measureScrollDepth();

        if ('IntersectionObserver' in window) {
          var sectionObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
              var sectionKey = sectionKeyForElement(entry.target);
              if (!sectionKey) {
                return;
              }

              if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
                markSectionVisible(sectionKey);
                if (!firedSectionViews[sectionKey]) {
                  firedSectionViews[sectionKey] = true;
                  sendGa4Event('section_view', {
                    section_id: sectionKey,
                    section_name: getGa4SectionName(sectionKey),
                  });
                }
              } else if (!entry.isIntersecting || entry.intersectionRatio < 0.35) {
                markSectionHidden(sectionKey);
              }
            });
          }, { threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] });

          getGa4TrackedSections().forEach(function(sectionNode) {
            sectionObserver.observe(sectionNode);
          });
        }

        if (!engagementTicker) {
          engagementTicker = window.setInterval(tickSectionEngagement, 1000);
        }

        document.addEventListener('visibilitychange', function() {
          if (document.visibilityState === 'hidden') {
            flushSectionEngagement(true);
          }
        });

        window.addEventListener('pagehide', function() {
          flushSectionEngagement(true);
        });

        document.addEventListener('click', function(event) {
          var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
          if (!link) {
            return;
          }

          if (link.hasAttribute('data-resume-download')) {
            return;
          }

          var href = (link.getAttribute('href') || '').trim();
          if (!href || href === '#') {
            return;
          }

          var sectionContext = resolveGa4SectionContext(link);
          var linkLabel = getGa4LinkLabel(link);
          var linkUrl = link.href || href;

          if (href.charAt(0) === '#') {
            var hashTarget = href.slice(1);
            sendGa4Event('nav_click', {
              section_id: hashTarget || sectionContext.section_id,
              link_label: linkLabel,
            });
            return;
          }

          var isContactLink = /^(mailto:|tel:|sms:)/i.test(href) ||
            /wa\.me|whatsapp\.com|api\.whatsapp\.com/i.test(href);

          if (isContactLink) {
            sendGa4Event('contact_click', {
              link_label: linkLabel,
              link_url: linkUrl,
              section_id: sectionContext.section_id,
            });
            return;
          }

          var portfolioRoot = link.closest('#portfolio, [data-portfolio-track], .portfolio-section');
          var ossRoot = link.closest('#oss-contributions');
          var isProjectLink = false;

          if (portfolioRoot) {
            var portfolioCard = link.closest('.portfolio-card');
            var projectName = '';
            if (portfolioCard) {
              var titleNode = portfolioCard.querySelector('h3');
              projectName = titleNode ? titleNode.textContent.trim() : '';
            }

            isProjectLink = link.classList.contains('portfolio-link') ||
              !!portfolioCard ||
              /github\.com|gitlab\.com/i.test(href);

            if (isProjectLink) {
              sendGa4Event('project_click', {
                project_name: projectName || linkLabel,
                link_label: linkLabel,
                link_url: linkUrl,
                section_id: sectionContext.section_id || 'portfolio',
              });
              return;
            }
          }

          if (ossRoot) {
            var ossRow = link.closest('tr');
            var ossProjectName = linkLabel;
            if (ossRow) {
              var ossProjectCell = ossRow.querySelector('.devstats-oss-project');
              if (ossProjectCell) {
                ossProjectName = ossProjectCell.textContent.trim() || ossProjectName;
              }
            }

            sendGa4Event('project_click', {
              project_name: ossProjectName,
              link_label: linkLabel,
              link_url: linkUrl,
              section_id: 'oss-contributions',
            });
            return;
          }

          if (/^https?:\/\//i.test(href) && link.target === '_blank') {
            sendGa4Event('outbound_click', {
              link_label: linkLabel,
              link_url: linkUrl,
              section_id: sectionContext.section_id,
            });
          }
        }, true);
      }

      initGa4EngagementTracking();

      function sanitizePid(value) {
        var normalized = String(value || '').trim().toLowerCase();
        if (!normalized) {
          return '';
        }
        return /^[a-f0-9]{16,64}$/.test(normalized) ? normalized : '';
      }

      function applyVariantTheme(variant) {
        if (!variant || typeof variant !== 'object') {
          return;
        }
        if ((variant.name || '').toLowerCase() === 'full') {
          hasActiveVariant = false;
          return;
        }
        hasActiveVariant = !!variant.pid;

        var root = document.documentElement;
        var theme = variant.theme || {};
        if (theme.primary) {
          root.style.setProperty('--variant-primary', theme.primary);
        }
        if (theme.secondary) {
          root.style.setProperty('--variant-secondary', theme.secondary);
        }

        document.body.classList.add('variant-active');
      }

      function updateCanonicalUrl() {
        try {
          var canonicalNode = document.querySelector('link[rel="canonical"]');
          if (!canonicalNode) {
            return;
          }
          var canonicalUrl = window.location.origin + window.location.pathname + window.location.search;
          canonicalNode.setAttribute('href', canonicalUrl);
        } catch (error) {
          // ignore URL handling errors
        }
      }

      function resolvePostulationPid() {
        var storageKey = 'resume_pid';
        var pidFromStorage = '';
        var pidFromQuery = '';

        try {
          pidFromStorage = sanitizePid(sessionStorage.getItem(storageKey) || '');
        } catch (error) {
          pidFromStorage = '';
        }

        try {
          var url = new URL(window.location.href);
          pidFromQuery = sanitizePid(url.searchParams.get('pid') || '');

          if (url.searchParams.has('pid')) {
            if (pidFromQuery !== '') {
              try {
                sessionStorage.setItem(storageKey, pidFromQuery);
              } catch (error) {
                // ignore storage errors and continue with query pid only
              }
            }

            if (pidFromQuery === '') {
              try {
                sessionStorage.removeItem(storageKey);
              } catch (error) {
                // ignore storage errors
              }
            }

            url.searchParams.delete('pid');
            var cleanUrl = url.pathname + (url.search || '') + (url.hash || '');
            window.history.replaceState({}, '', cleanUrl);
          }
        } catch (error) {
          // ignore URL parsing errors
        }

        return pidFromQuery || pidFromStorage || '';
      }

      function withPid(path) {
        if (!currentPid) {
          return path;
        }

        var separator = path.indexOf('?') === -1 ? '?' : '&';
        return path + separator + 'pid=' + encodeURIComponent(currentPid);
      }

      function fetchResume() {
        return requestJson(apiBase + withPid('/resume'), {
          headers: { 'Accept': 'application/json' },
          cache: 'no-store',
        }).catch(function(error) {
          console.warn('Resume API unavailable, falling back to local JSON.', error);
          return requestJson('/' + fallbackUrl, { cache: 'no-store' });
        });
      }

      function fetchDevStats() {
        return requestJson(apiBase + '/resume/dev-stats', {
          headers: { 'Accept': 'application/json' },
          cache: 'no-store',
        }).catch(function(error) {
          console.warn('Dev stats endpoint unavailable.', error);
          return null;
        });
      }

      function fetchOssContributions() {
        return requestJson(apiBase + '/resume/oss-contributions', {
          headers: { 'Accept': 'application/json' },
          cache: 'no-store',
        }).catch(function(error) {
          console.warn('OSS contributions endpoint unavailable.', error);
          return null;
        });
      }

      function updateResumeDownloadLinks() {
        var downloadUrl = apiBase + withPid('/resume/pdf');
        document.querySelectorAll('[data-resume-download]').forEach(function(link) {
          link.setAttribute('href', downloadUrl);
        });
      }

      updateResumeDownloadLinks();
      bindResumeDownloadAnalytics();

      Promise.all([fetchResume(), fetchDevStats(), fetchOssContributions()])
        .then(function(results) {
          var data = results[0] || {};
          var devStats = results[1];
          var ossContributions = results[2];
          activeVariantMeta = data._variant || {};
          sendVariantAnalyticsPageView(activeVariantMeta);
          updateCanonicalUrl();
          applyVariantTheme(data._variant || null);
          applySiteMedia(data.site_media || null);
          hydrateProfile(data.profile || {});
          hydrateAbout(data.about || {});
          renderExperience(data.experience || []);
          renderAwards(data.awards || []);
          renderSkills(data.skills || {});
          renderEducation(data.education || []);
          renderPortfolio(data.portfolio || []);
          renderContact(data.contact || {}, data.profile || {});
          renderSocial(data.social || []);
          renderDevStats(devStats);
          renderOssContributions(ossContributions);
          animateOnScroll();
        })
        .catch(function(error) {
          console.warn('Unable to load resume data from API:', error);
        });
    })();
    
    // ============================================
    // Smooth Scrolling for Navigation Links
    // ============================================
    $('a[href^="#"]').on('click', function(e) {
      var target = $(this.getAttribute('href'));
      if (target.length) {
        e.preventDefault();
        $('html, body').stop().animate({
          scrollTop: target.offset().top - 80
        }, 1000, 'easeInOutExpo');
        
        // Update active nav item
        $('.navbar-nav li').removeClass('active');
        $(this).parent().addClass('active');
      }
    });

    // ============================================
    // Navbar Scroll Effect
    // ============================================
    $(window).on('scroll', function() {
      if ($(window).scrollTop() > 50) {
        $('#main-nav').addClass('scrolled');
      } else {
        $('#main-nav').removeClass('scrolled');
      }
    });

    // ============================================
    // Active Navigation Item on Scroll
    // ============================================
    $(window).on('scroll', function() {
      var scrollPos = $(window).scrollTop() + 100;
      
      $('.navbar-nav a[href^="#"]').each(function() {
        var currLink = $(this);
        var refElement = $(currLink.attr('href'));
        
        if (refElement.length && 
            refElement.position().top <= scrollPos && 
            refElement.position().top + refElement.height() > scrollPos) {
          $('.navbar-nav li').removeClass('active');
          currLink.parent().addClass('active');
        }
      });
    });

    // ============================================
    // Portfolio Lightbox (Simple Implementation)
    // ============================================
    $('.portfolio-link[data-lightbox]').on('click', function(e) {
      e.preventDefault();
      var imgSrc = $(this).attr('href');
      
      // Create lightbox overlay
      var lightbox = $('<div class="lightbox-overlay"></div>');
      var lightboxImg = $('<img src="' + imgSrc + '" class="lightbox-image">');
      var lightboxClose = $('<span class="lightbox-close">&times;</span>');
      
      lightbox.append(lightboxImg).append(lightboxClose);
      $('body').append(lightbox);
      $('body').css('overflow', 'hidden');
      
      // Close on click
      lightboxClose.on('click', function() {
        lightbox.fadeOut(300, function() {
          $(this).remove();
          $('body').css('overflow', 'auto');
        });
      });
      
      lightbox.on('click', function(e) {
        if (e.target === this) {
          lightboxClose.click();
        }
      });
      
      // Close on ESC key
      $(document).on('keyup.lightbox', function(e) {
        if (e.keyCode === 27) {
          lightboxClose.click();
          $(document).off('keyup.lightbox');
        }
      });
      
      lightbox.fadeIn(300);
    });

    // ============================================
    // Animate on Scroll
    // ============================================
    function animateOnScroll() {
      $('.timeline-item, .skill-category, .portfolio-card, .highlight-item, .contact-card, .devstats-card, .devstats-panel').each(function() {
        var elementTop = $(this).offset().top;
        var elementBottom = elementTop + $(this).outerHeight();
        var viewportTop = $(window).scrollTop();
        var viewportBottom = viewportTop + $(window).height();
        
        if (elementBottom > viewportTop && elementTop < viewportBottom) {
          $(this).addClass('animate-in');
        }
      });
    }

    $(window).on('scroll', animateOnScroll);
    animateOnScroll(); // Run on page load

    // ============================================
    // Counter Animation for Stats
    // ============================================
    function animateCounter() {
      $('.stat-number').each(function() {
        var $this = $(this);
        var countTo = $this.text();
        
        if (countTo.includes('+')) {
          var num = parseInt(countTo.replace('+', ''));
          $({ countNum: 0 }).animate({
            countNum: num
          }, {
            duration: 2000,
            easing: 'swing',
            step: function() {
              $this.text(Math.floor(this.countNum) + '+');
            },
            complete: function() {
              $this.text(countTo);
            }
          });
        } else if (countTo.includes('%')) {
          $this.text(countTo); // Keep 100% as is
        }
      });
    }

    // Trigger counter animation when hero section is in view
    $(window).on('scroll', function() {
      var heroBottom = $('.hero-section').offset().top + $('.hero-section').outerHeight();
      var scrollTop = $(window).scrollTop() + $(window).height();
      
      if (scrollTop > heroBottom && !$('.stat-number').hasClass('counted')) {
        $('.stat-number').addClass('counted');
        animateCounter();
      }
    });

    // ============================================
    // Horizontal Carousel Controls (portfolio + achievements)
    // ============================================
    function initHorizontalCarousel(track, prevBtn, nextBtn, slideSelector) {
      if (!track) {
        return function() {};
      }

      var slideQuery = slideSelector || '.portfolio-slide, .achievement-slide';

      function getGap() {
        var styles = window.getComputedStyle(track);
        var gap = styles.columnGap || styles.gap || '0';
        return parseFloat(gap) || 0;
      }

      function getScrollAmount() {
        var slide = track.querySelector(slideQuery);
        if (!slide) return track.clientWidth;
        return slide.getBoundingClientRect().width + getGap();
      }

      function updateControls() {
        if (!prevBtn || !nextBtn) return;
        var maxScroll = track.scrollWidth - track.clientWidth;
        prevBtn.disabled = track.scrollLeft <= 5;
        nextBtn.disabled = track.scrollLeft >= maxScroll - 5;
      }

      function scrollTrack(direction) {
        track.scrollBy({
          left: direction * getScrollAmount(),
          behavior: 'smooth'
        });
      }

      if (!track.dataset.carouselBound) {
        track.dataset.carouselBound = '1';
        if (prevBtn) {
          prevBtn.addEventListener('click', function() {
            scrollTrack(-1);
          });
        }
        if (nextBtn) {
          nextBtn.addEventListener('click', function() {
            scrollTrack(1);
          });
        }
        track.addEventListener('scroll', updateControls);
        window.addEventListener('resize', updateControls);
      }

      updateControls();
      return updateControls;
    }

    (function() {
      var portfolioCarousel = document.querySelector('.portfolio-carousel');
      var portfolioTrack = document.getElementById('portfolio-track');
      if (!portfolioCarousel || !portfolioTrack) return;

      initHorizontalCarousel(
        portfolioTrack,
        portfolioCarousel.querySelector('.carousel-control.prev'),
        portfolioCarousel.querySelector('.carousel-control.next'),
        '.portfolio-slide'
      );
    })();

    (function() {
      var achievementsCarousel = document.querySelector('[data-achievements-carousel]');
      var achievementsTrack = document.querySelector('[data-achievements-track]');
      if (!achievementsCarousel || !achievementsTrack) return;

      window.refreshAchievementsCarousel = initHorizontalCarousel(
        achievementsTrack,
        achievementsCarousel.querySelector('.achievements-carousel-prev'),
        achievementsCarousel.querySelector('.achievements-carousel-next'),
        '.achievement-slide'
      );
    })();

    // ============================================
    // Mobile Menu Close on Link Click
    // ============================================
    $('.navbar-nav a').on('click', function() {
      if ($(window).width() < 768) {
        $('.navbar-collapse').collapse('hide');
      }
    });

    // ============================================
    // Form Validation (if forms are added later)
    // ============================================
    // Placeholder for future form handling

    // ============================================
    // Loading Animation
    // ============================================
    $(window).on('load', function() {
      $('body').addClass('loaded');
    });

  });

  // ============================================
  // Easing function for smooth scrolling
  // ============================================
  $.easing.easeInOutExpo = function(x, t, b, c, d) {
    if (t === 0) return b;
    if (t === d) return b + c;
    if ((t /= d / 2) < 1) return c / 2 * Math.pow(2, 10 * (t - 1)) + b;
    return c / 2 * (-Math.pow(2, -10 * --t) + 2) + b;
  };

})(jQuery);

// ============================================
// Lightbox CSS (injected via JS)
// ============================================
var lightboxStyle = document.createElement('style');
lightboxStyle.textContent = `
  .lightbox-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.95);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
  }
  
  .lightbox-image {
    max-width: 90%;
    max-height: 90%;
    object-fit: contain;
    border-radius: 8px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }
  
  .lightbox-close {
    position: absolute;
    top: 2rem;
    right: 2rem;
    color: white;
    font-size: 3rem;
    cursor: pointer;
    width: 50px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    transition: all 0.3s ease;
  }
  
  .lightbox-close:hover {
    background: rgba(255, 255, 255, 0.2);
    transform: scale(1.1);
  }
  
  @media (max-width: 768px) {
    .lightbox-image {
      max-width: 95%;
      max-height: 95%;
    }
    
    .lightbox-close {
      top: 1rem;
      right: 1rem;
      font-size: 2rem;
      width: 40px;
      height: 40px;
    }
  }
`;
document.head.appendChild(lightboxStyle);

// ============================================
// Animation CSS (injected via JS)
// ============================================
var animationStyle = document.createElement('style');
animationStyle.textContent = `
  .timeline-item,
  .skill-category,
  .portfolio-card,
  .highlight-item,
  .contact-card,
  .devstats-card,
  .devstats-panel {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.6s ease, transform 0.6s ease;
  }
  
  .timeline-item.animate-in,
  .skill-category.animate-in,
  .portfolio-card.animate-in,
  .highlight-item.animate-in,
  .contact-card.animate-in,
  .devstats-card.animate-in,
  .devstats-panel.animate-in {
    opacity: 1;
    transform: translateY(0);
  }
`;
document.head.appendChild(animationStyle);
