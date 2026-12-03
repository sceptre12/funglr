(function (angular) {
  'use strict';

  function messageOf(err) {
    if (err && err.details && err.details.length) return err.details.join(' ');
    return (err && err.message) || 'Something went wrong';
  }

  angular
    .module('funglr.auth')
    .factory('fgAfterLogin', [
      '$state',
      'fgSession',
      function ($state, fgSession) {
        // Goes to the remembered state, falling back to the feed.
        return function () {
          var back = fgSession.consumeReturnTo();
          if (back && back.state) return $state.go(back.state, back.params || {});
          return $state.go('funglr.user.feed');
        };
      },
    ])
    .controller('SignUpController', [
      'fgAuth',
      'fgAfterLogin',
      function (fgAuth, fgAfterLogin) {
        var vm = this;
        vm.user = {};
        vm.error = null;
        vm.register = function () {
          vm.error = null;
          try {
            fgAuth.register(vm.user);
            fgAuth.login(vm.user.email, vm.user.password);
          } catch (err) {
            vm.error = messageOf(err);
            return;
          }
          fgAfterLogin();
        };
      },
    ])
    .controller('LoginController', [
      'fgAuth',
      'fgAfterLogin',
      function (fgAuth, fgAfterLogin) {
        var vm = this;
        vm.user = {};
        vm.error = null;
        vm.login = function () {
          vm.error = null;
          try {
            fgAuth.login(vm.user.email, vm.user.password);
          } catch (err) {
            vm.error = messageOf(err);
            return;
          }
          fgAfterLogin();
        };
      },
    ]);
})(window.angular);
