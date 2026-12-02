(function (angular) {
  'use strict';

  // F0 STUB (W02 replaces it): in-memory session, not persisted. Contract surface only.
  angular.module('funglr.session').factory('fgSession', [
    '$rootScope',
    'fgUsers',
    function ($rootScope, fgUsers) {
      var userId = null;
      var returnTo = null;
      var session = {
        currentUserId: function () {
          return userId;
        },
        currentUser: function () {
          return userId ? fgUsers.get(userId) : null;
        },
        start: function (id) {
          userId = id;
          $rootScope.currentUser = session.currentUser();
        },
        end: function () {
          userId = null;
          $rootScope.currentUser = null;
        },
        setReturnTo: function (state, params) {
          returnTo = { state: state, params: params || {} };
        },
        consumeReturnTo: function () {
          var r = returnTo;
          returnTo = null;
          return r;
        },
      };
      return session;
    },
  ]);
})(window.angular);
