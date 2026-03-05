const fs = require('fs');
const content = fs.readFileSync('index.html', 'utf8');

const sidebarHtml = `
    <div class="notion-layout">
      <!-- NOTION SIDEBAR -->
      <aside class="sidebar">
        <div class="sidebar-top">
           <div class="workspace-profile">
             <div class="workspace-icon" style="font-size: 24px;">🐇</div>
             <span class="workspace-name">Matrix Workspace</span>
           </div>
        </div>
        <div class="sidebar-scroll">
          <div class="sidebar-menu">
            <a href="#" class="sidebar-item"><i data-lucide="search" style="width: 14px; height: 14px;"></i> Search</a>
            <a href="#" class="sidebar-item"><i data-lucide="clock" style="width: 14px; height: 14px;"></i> Updates</a>
            <a href="#" class="sidebar-item"><i data-lucide="settings" style="width: 14px; height: 14px;"></i> Settings & members</a>
          </div>
          
          <div class="sidebar-section">
            <div class="section-title">Favorites</div>
            <a href="#" class="sidebar-item active"><i data-lucide="cpu" style="width: 14px; height: 14px;"></i> neural net</a>
            <a href="#" class="sidebar-item"><i data-lucide="aperture" style="width: 14px; height: 14px;"></i> PeachMedia</a>
            <a href="#" class="sidebar-item"><i data-lucide="check-square" style="width: 14px; height: 14px;"></i> things to do</a>
          </div>
          
          <div class="sidebar-section">
            <div class="section-title">Private</div>
            <a href="#" class="sidebar-item"><i data-lucide="file-text" style="width: 14px; height: 14px;"></i> Personal Notes</a>
            <a href="#" class="sidebar-item"><i data-lucide="pie-chart" style="width: 14px; height: 14px;"></i> Finance</a>
            <a href="#" class="sidebar-item"><i data-lucide="activity" style="width: 14px; height: 14px;"></i> Workout</a>
            <a href="#" class="sidebar-item"><i data-lucide="box" style="width: 14px; height: 14px;"></i> RugLabs</a>
            <a href="#" class="sidebar-item"><i data-lucide="hexagon" style="width: 14px; height: 14px;"></i> Utopium</a>
            <a href="#" class="sidebar-item"><i data-lucide="bookmark" style="width: 14px; height: 14px;"></i> LikeButter</a>
            <a href="#" class="sidebar-item"><i data-lucide="hash" style="width: 14px; height: 14px;"></i> Social media</a>
            <a href="#" class="sidebar-item"><i data-lucide="music" style="width: 14px; height: 14px;"></i> Cherry's</a>
            <a href="#" class="sidebar-item"><i data-lucide="archive" style="width: 14px; height: 14px;"></i> Archive</a>
            <a href="#" class="sidebar-item" style="color: var(--text-muted);"><i data-lucide="plus" style="width: 14px; height: 14px;"></i> New page</a>
          </div>
          
          <!-- Matrix Rain Easter Egg -->
          <div class="matrix-rain-container">
            <div class="matrix-rain">0101011010010110·110·01010</div>
            <div class="matrix-rain" style="animation-delay: 0.5s; left: 20%;">1010010101101001·101·10100</div>
            <div class="matrix-rain" style="animation-delay: 1.2s; left: 50%;">0010101010111010·001·01010</div>
            <div class="matrix-rain" style="animation-delay: 0.8s; left: 80%;">1110100101010110·111·01001</div>
          </div>
        </div>
      </aside>

      <!-- MAIN WORKSPACE -->
      <main class="main-workspace">
`;

// Wrap the current .app-container
const newHtml = content.replace('<body>', '<body>\n' + sidebarHtml).replace('<div id="modal" class="modal">', '      </main>\n    </div>\n\n    <div id="modal" class="modal">');

fs.writeFileSync('index.html', newHtml);
