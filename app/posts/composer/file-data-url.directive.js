(function (angular) {
  'use strict';

  /**
   * <input type="file" fg-file-data-url accept="image/*" ng-model="form.fields.media">
   * Sets the model to {name, mime, size, dataUrl} for the chosen file (null when none is chosen).
   * It replaces the text-input handling AngularJS attaches to <input ng-model>, which would set the
   * model to the "C:\fakepath\..." string instead.
   */
  angular.module('funglr.core').directive('fgFileDataUrl', [
    '$window',
    function ($window) {
      return {
        restrict: 'A',
        require: 'ngModel',
        link: function (scope, element, attrs, ngModel) {
          element.off('input change');
          ngModel.$formatters.length = 0;
          ngModel.$parsers.length = 0;
          ngModel.$render = function () {
            if (!ngModel.$modelValue) element.val('');
          };
          element.on('change', function () {
            var file = element[0].files && element[0].files[0];
            if (!file) {
              scope.$apply(function () {
                ngModel.$setViewValue(null);
              });
              return;
            }
            var reader = new $window.FileReader();
            reader.onload = function () {
              scope.$apply(function () {
                ngModel.$setViewValue({ name: file.name, mime: file.type, size: file.size, dataUrl: reader.result });
              });
            };
            reader.readAsDataURL(file);
          });
        },
      };
    },
  ]);
})(window.angular);
