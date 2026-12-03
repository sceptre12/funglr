(function (angular) {
  'use strict';

  var KEY = 'funglr:v1:session';

  // fgSession: the signed-in user id, persisted as JSON {userId} under funglr:v1:session.
  angular.module('funglr.session').factory('fgSession', [
    '$rootScope',
    'fgUsers',
    'fgStorageAdapter',
    'FgError',
    function ($rootScope, fgUsers, fgStorageAdapter, FgError) {
      var userId = null;
      var returnTo = null;

      function clear() {
        userId = null;
        $rootScope.currentUser = null;
        fgStorageAdapter.removeItem(KEY);
      }

      function restore() {
        var raw = fgStorageAdapter.getItem(KEY);
        if (raw === null || raw === undefined) return;
        var saved = null;
        try {
          saved = JSON.parse(raw);
        } catch {
          saved = null;
        }
        var user = saved && typeof saved.userId === 'string' ? fgUsers.get(saved.userId) : null;
        if (!user) return clear();
        userId = user.id;
        $rootScope.currentUser = user;
      }

      // The held user, or null; a user that no longer exists ends the session.
      function held() {
        if (!userId) return null;
        var user = fgUsers.get(userId);
        if (!user) clear();
        return user;
      }

      var session = {
        currentUserId: function () {
          return held() ? userId : null;
        },
        currentUser: function () {
          return held();
        },
        start: function (id) {
          try {
            fgStorageAdapter.setItem(KEY, JSON.stringify({ userId: id }));
          } catch (e) {
            throw new FgError('QUOTA', 'Browser storage is full; the session was not saved', e && e.message);
          }
          userId = id;
          $rootScope.currentUser = fgUsers.get(id);
        },
        end: clear,
        setReturnTo: function (state, params) {
          returnTo = { state: state, params: params || {} };
        },
        consumeReturnTo: function () {
          var r = returnTo;
          returnTo = null;
          return r;
        },
      };

      restore();
      return session;
    },
  ]);
})(window.angular);
