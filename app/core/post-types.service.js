(function (angular) {
  'use strict';

  /**
   * fgPostTypes: registry of post types. Rows register theirs from a run block:
   *   fgPostTypes.register('text', {label, icon, formTemplateUrl, formController, bodyTemplateUrl,
   *                                 validate: function (fields) { return arrayOfErrorStrings; }});
   * `icon` is a CSS class string (e.g. 'glyphicon glyphicon-font'). A body template is rendered by
   * <fg-post-card> and reads `post` (the Post record) and `card.item` (the FeedItem).
   */
  angular.module('funglr.core').factory('fgPostTypes', [
    'FgError',
    function (FgError) {
      var order = [];
      var defs = {};

      function view(type) {
        return angular.extend({}, defs[type], { type: type });
      }

      return {
        register: function (type, def) {
          if (typeof type !== 'string' || !type) throw new FgError('VALIDATION', 'A post type needs a name');
          if (!angular.isObject(def)) throw new FgError('VALIDATION', 'Post type ' + type + ' needs a definition');
          if (Object.prototype.hasOwnProperty.call(defs, type)) {
            throw new FgError('CONFLICT', 'Post type ' + type + ' is already registered');
          }
          defs[type] = angular.extend({}, def);
          order.push(type);
        },
        get: function (type) {
          return Object.prototype.hasOwnProperty.call(defs, type) ? view(type) : null;
        },
        list: function () {
          return order.map(view);
        },
      };
    },
  ]);
})(window.angular);
