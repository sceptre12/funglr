(function (angular) {
  'use strict';

  // F0 STUB (W01 replaces it): register({firstname, lastname, email, password}) -> user,
  // login(email, password) -> user (calls fgSession.start), logout(). Every method throws NOT_IMPLEMENTED.
  angular.module('funglr.auth').factory('fgAuth', [
    'FgError',
    function (FgError) {
      function notImplemented() {
        throw new FgError('NOT_IMPLEMENTED', 'fgAuth is not implemented yet');
      }
      return { register: notImplemented, login: notImplemented, logout: notImplemented };
    },
  ]);
})(window.angular);
