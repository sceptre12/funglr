(function (angular) {
  'use strict';

  /**
   * fgPosts: the only writer of the `posts` collection.
   * Post = {id, ownerId, type, title, subject, body, media?: {name, mime, size, dataUrl}, createdAt}.
   * Access rules: create needs a signed-in user (FORBIDDEN); remove needs the owner (FORBIDDEN).
   */
  angular.module('funglr.core').factory('fgPosts', [
    'fgStore',
    'fgSession',
    'fgPostTypes',
    'FgError',
    function (fgStore, fgSession, fgPostTypes, FgError) {
      var hooks = [];

      function text(value) {
        return value === undefined || value === null ? '' : String(value);
      }

      return {
        create: function (type, fields) {
          var ownerId = fgSession.currentUserId();
          if (!ownerId) throw new FgError('FORBIDDEN', 'Sign in to post');
          var def = fgPostTypes.get(type);
          if (!def) throw new FgError('VALIDATION', 'Unknown post type: ' + type, ['Unknown post type']);
          var f = fields || {};
          var errors = def.validate ? def.validate(f) || [] : [];
          if (errors.length) throw new FgError('VALIDATION', errors.join(' '), errors);
          var record = { ownerId: ownerId, type: type, title: text(f.title), subject: text(f.subject), body: text(f.body) };
          if (f.media) {
            record.media = { name: f.media.name, mime: f.media.mime, size: f.media.size, dataUrl: f.media.dataUrl };
          }
          return fgStore.insert('posts', record);
        },
        get: function (id) {
          return fgStore.get('posts', id);
        },
        listByOwner: function (uid) {
          return fgStore.list('posts', function (p) {
            return p.ownerId === uid;
          });
        },
        listAll: function () {
          return fgStore.list('posts');
        },
        // Removes the post, then calls every onRemove hook with its id (other rows cascade there).
        remove: function (id) {
          var post = fgStore.get('posts', id);
          if (!post) throw new FgError('NOT_FOUND', 'No such post');
          var uid = fgSession.currentUserId();
          if (!uid || uid !== post.ownerId) throw new FgError('FORBIDDEN', 'Only the owner can delete this post');
          fgStore.remove('posts', id);
          hooks.slice().forEach(function (fn) {
            fn(id);
          });
          return true;
        },
        onRemove: function (fn) {
          hooks.push(fn);
          return function () {
            hooks = hooks.filter(function (h) {
              return h !== fn;
            });
          };
        },
      };
    },
  ]);
})(window.angular);
