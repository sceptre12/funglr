(function (angular) {
  'use strict';

  // <fg-composer-bar>: one button per registered post type; each opens fgComposer for that type.
  angular.module('funglr.core').directive('fgComposerBar', [
    'fgPostTypes',
    'fgComposer',
    function (fgPostTypes, fgComposer) {
      return {
        restrict: 'E',
        scope: {},
        templateUrl: 'app/posts/composer/composer-bar.html',
        controllerAs: 'bar',
        controller: function () {
          var bar = this;
          bar.types = fgPostTypes.list();
          bar.open = function (type) {
            var modal = fgComposer.open(type);
            // Dismissing the modal rejects `result`; that is not an error.
            if (modal && modal.result && modal.result.catch) modal.result.catch(angular.noop);
            return modal;
          };
        },
      };
    },
  ]);
})(window.angular);
