(function (angular) {
  'use strict';

  // F0 STUB (W02 owns it): requireUser() resolves the signed-in user or rejects with 'AUTH_REQUIRED'.
  angular.module('funglr.session').factory('fgGuard', [
    '$q',
    'fgSession',
    function ($q, fgSession) {
      return {
        requireUser: function () {
          var user = fgSession.currentUser();
          return user ? $q.resolve(user) : $q.reject('AUTH_REQUIRED');
        },
      };
    },
  ]);
})(window.angular);
