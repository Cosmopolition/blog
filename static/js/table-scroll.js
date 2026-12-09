// 给文章正文里的表格包一层可横向滑动的容器。
// 手机上列宽超出屏幕时，表格原本会被裁掉且无法滑动；包一层后可以横向滑动。
// 桌面端表格布局不受影响（表格本身仍是 table）。
(function () {
  function wrapTables() {
    var tables = document.querySelectorAll('.bl-post-body table');
    for (var i = 0; i < tables.length; i++) {
      var t = tables[i];
      var parent = t.parentNode;
      if (!parent) continue;
      if (parent.classList && parent.classList.contains('table-scroll')) continue;
      var wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      parent.insertBefore(wrap, t);
      wrap.appendChild(t);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wrapTables);
  } else {
    wrapTables();
  }
})();
