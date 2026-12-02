(function (angular) {
  'use strict';

  /**
   * fgComposer.open(type) opens the type's form in a modal and returns the $uibModal instance
   * (its `result` resolves with the created post). Form controller contract (frozen):
   *   injects fgPosts, $uibModalInstance and postType; exposes form.fields = {title, subject, body, media},
   *   form.errors (string[]), form.submit() -> fgPosts.create(postType, form.fields), close with the post,
   *   on VALIDATION set form.errors = err.details; form.cancel() -> $uibModalInstance.dismiss('cancel').
   */
  angular.module('funglr.core').factory('fgComposer', [
    '$uibModal',
    'fgPostTypes',
    'FgError',
    function ($uibModal, fgPostTypes, FgError) {
      return {
        open: function (type) {
          var def = fgPostTypes.get(type);
          if (!def) throw new FgError('NOT_FOUND', 'Unknown post type: ' + type);
          return $uibModal.open({
            templateUrl: def.formTemplateUrl,
            controller: def.formController,
            controllerAs: 'form',
            resolve: {
              postType: function () {
                return type;
              },
            },
          });
        },
      };
    },
  ]);
})(window.angular);
