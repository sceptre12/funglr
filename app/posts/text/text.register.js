(function (angular) {
  'use strict';

  var TITLE_MAX = 120;
  var BODY_MAX = 5000;

  function present(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  // Registers the `text` post type: title required (max 120), body required (max 5000).
  angular.module('funglr.posts.text').run([
    'fgPostTypes',
    function (fgPostTypes) {
      fgPostTypes.register('text', {
        label: 'Text',
        icon: 'glyphicon glyphicon-font',
        formTemplateUrl: 'app/posts/text/text-form.html',
        formController: 'TextPostFormCtrl',
        bodyTemplateUrl: 'app/posts/text/text-body.html',
        validate: function (fields) {
          var f = fields || {};
          var errors = [];
          if (!present(f.title)) errors.push('Title is required.');
          else if (f.title.length > TITLE_MAX) errors.push('Title must be at most ' + TITLE_MAX + ' characters.');
          if (!present(f.body)) errors.push('Body is required.');
          else if (f.body.length > BODY_MAX) errors.push('Body must be at most ' + BODY_MAX + ' characters.');
          return errors;
        },
      });
    },
  ]);
})(window.angular);
