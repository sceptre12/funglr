(function (angular) {
  'use strict';

  // fgUsers: read-only view of the `users` collection (only fgAuth writes users).
  // A user record is {id, firstname, lastname, email, passwordHash, createdAt}.
  angular.module('funglr.core').factory('fgUsers', [
    'fgStore',
    function (fgStore) {
      return {
        get: function (id) {
          return fgStore.get('users', id);
        },
        list: function () {
          return fgStore.list('users');
        },
        displayName: function (id) {
          var user = id ? fgStore.get('users', id) : null;
          if (!user) return 'Unknown';
          return [user.firstname, user.lastname].filter(Boolean).join(' ') || 'Unknown';
        },
      };
    },
  ]);
})(window.angular);
