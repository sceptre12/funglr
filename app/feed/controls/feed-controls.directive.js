(function (angular) {
  'use strict';

  // <fg-feed-controls query on-change>: edits `query` ({sort, types, source}) in place and calls on-change.
  angular.module('funglr.feed.controls').directive('fgFeedControls', [
    'fgPostTypes',
    function (fgPostTypes) {
      return {
        restrict: 'E',
        scope: { query: '=', onChange: '&' },
        bindToController: true,
        templateUrl: 'app/feed/controls/feed-controls.html',
        controllerAs: 'ctrl',
        controller: function () {
          var ctrl = this;
          ctrl.types = fgPostTypes.list();

          ctrl.changed = function () {
            ctrl.onChange();
          };

          ctrl.isChecked = function (name) {
            return !!(ctrl.query && ctrl.query.types && ctrl.query.types.indexOf(name) >= 0);
          };

          ctrl.toggle = function (name) {
            var types = (ctrl.query.types || []).slice();
            var at = types.indexOf(name);
            if (at >= 0) types.splice(at, 1);
            else types.push(name);
            ctrl.query.types = types;
            ctrl.changed();
          };
        },
      };
    },
  ]);
})(window.angular);
