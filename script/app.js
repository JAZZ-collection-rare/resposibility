$(function() {
    "use strict";
    var project = {
        name: "Responsibility Project",
        fps: 60,
        files: {
            "src/main.rsps": { content: 'app("My First App")\n\nmain() {\n    screen({ background: "#ffffff", padding: 24 })\n\n    navbar([\n        { text: "Home" },\n        { text: "About" },\n        { text: "Contact" }\n    ])\n\n    text("Hello Responsibility", { size: 30, color: "#172033" })\n    text("A real programming language with a simple syntax.", { size: 15, color: "#64748b" })\n\n    button("Click Me", {\n        color: "#2563eb",\n        onClick: function() {\n            alert("Welcome to Responsibility!")\n        }\n    })\n\n    tabs([{ text: "Overview" }, { text: "Features" }, { text: "About" }])\n    bottomnav([{ text: "Home" }, { text: "Search" }, { text: "Profile" }])\n}\n' },
            "README.md": { content: "# Tadart project\\n\\nA starter project for Responsibility.\\n" }
        },
        folders: ["", "src"],
        selected: "src/main.rsps",
        openFolders: ["src"],
        openFiles: ["src/main.rsps"]
    };
    var dialogAction = null;
    var lastBuild = null;
    var currentResult = null;

    function say(message, type) {
        $("<div>").addClass("message " + (type || "")).text(message).appendTo("#output");
        $("#output").scrollTop($("#output")[0].scrollHeight);
    }
    function status(message) { $("#status").text(message); }
    function fileName(path) { return path.split("/").pop(); }
    function parentPath(path) { var parts = path.split("/"); parts.pop(); return parts.join("/"); }
    function isFile(path) { return Object.prototype.hasOwnProperty.call(project.files, path); }
    function isFolder(path) { return $.inArray(path, project.folders) !== -1; }
    function uniquePath(path) {
        var candidate = path, number = 1;
        while (isFile(candidate) || isFolder(candidate)) {
            var slash = candidate.lastIndexOf("/");
            var prefix = slash < 0 ? "" : candidate.slice(0, slash + 1);
            var name = slash < 0 ? candidate : candidate.slice(slash + 1);
            var dot = name.lastIndexOf(".");
            candidate = prefix + (dot > 0 ? name.slice(0, dot) + "_" + number + name.slice(dot) : name + "_" + number);
            number += 1;
        }
        return candidate;
    }
    function saveProject() {
        if (isFile(project.selected)) { project.files[project.selected].content = $("#editor").val(); }
        localStorage.setItem("tadart.project.v02", JSON.stringify(project));
        status("Project saved locally");
        say("Project saved in this browser.", "success");
    }
    function loadProject() {
        var saved = localStorage.getItem("tadart.project.v02");
        if (!saved) { return; }
        try {
            var data = JSON.parse(saved);
            if (data && data.files && data.folders) { project = $.extend(project, data); }
        } catch (error) { say("Saved project could not be loaded: " + error.message, "error"); }
    }
    function selectedFolder() {
        return isFolder(project.selected) ? project.selected : parentPath(project.selected || "");
    }
    function renderTree() {
        var $tree = $("#tree").empty();
        var rows = [];
        $.each(project.folders, function(_, path) {
            if (path && project.folders.indexOf(parentPath(path)) !== -1) { rows.push({ path: path, type: "folder" }); }
        });
        $.each(project.files, function(path) { rows.push({ path: path, type: "file" }); });
        rows.sort(function(a, b) {
            var da = a.path.split("/").length, db = b.path.split("/").length;
            if (da !== db) { return da - db; }
            if (a.type !== b.type) { return a.type === "folder" ? -1 : 1; }
            return a.path.localeCompare(b.path);
        });
        var collapsed = {};
        $.each(rows, function(_, item) {
            var parent = parentPath(item.path);
            if (parent && collapsed[parent]) { collapsed[item.path] = true; return; }
            var depth = item.path.split("/").length - 1;
            var $row = $("<div>").addClass("tree-row").toggleClass("selected", project.selected === item.path)
                .css("padding-left", (7 + depth * 15) + "px").attr("data-path", item.path).attr("data-type", item.type);
            if (item.type === "folder") {
                var expanded = $.inArray(item.path, project.openFolders) !== -1;
                $row.append($("<span>").addClass("tree-arrow").text(expanded ? "▾" : "▸"));
                $row.append($("<span>").addClass("tree-icon").text("▰"));
                $row.append($("<span>").addClass("tree-name").text(fileName(item.path)));
                collapsed[item.path] = !expanded;
            } else {
                $row.append($("<span>").addClass("tree-arrow"));
                $row.append($("<span>").addClass("tree-icon").text(item.path.endsWith(".rsps") ? "R" : item.path.endsWith(".js") ? "JS" : "#"));
                $row.append($("<span>").addClass("tree-name").text(fileName(item.path)));
            }
            $tree.append($row);
        });
        $("#fileCount").text(Object.keys(project.files).length + " files");
        $("#rootName").text(project.name.toUpperCase());
    }
    function renderTabs() {
        var $tabs = $("#tabs").empty();
        $.each(project.openFiles, function(_, path) {
            if (isFile(path)) {
                $("<button>").addClass("tab").toggleClass("active", path === project.selected)
                    .attr("data-path", path).text(fileName(path) + " ×").appendTo($tabs);
            }
        });
    }
    function updateEditor() {
        $("#editor").val(isFile(project.selected) ? project.files[project.selected].content : "");
        $("#language").text(project.selected.endsWith(".rsps") ? "Responsibility" : (fileName(project.selected).split(".").pop() || "Text").toUpperCase());
        updateNumbers();
        renderTree();
        renderTabs();
        updateCursor();
    }
    function selectFile(path) {
        if (!isFile(path)) { return; }
        project.selected = path;
        if ($.inArray(path, project.openFiles) === -1) { project.openFiles.push(path); }
        updateEditor();
    }
    function updateNumbers() {
        var count = $("#editor").val().split("\n").length;
        var lines = [];
        for (var i = 1; i <= count; i += 1) { lines.push(i); }
        $("#numbers").text(lines.join("\n")).scrollTop($("#editor").scrollTop());
    }
    function updateCursor() {
        var editor = $("#editor")[0];
        if (!editor) { return; }
        var parts = editor.value.slice(0, editor.selectionStart).split("\n");
        $("#cursor").text("Ln " + parts.length + ", Col " + (parts[parts.length - 1].length + 1));
    }
    function openDialog(title, description, placeholder, action, value) {
        dialogAction = action;
        $("#dialogTitle").text(title);
        $("#dialogText").text(description || "");
        $("#dialogValue").attr("placeholder", placeholder || "").val(value || "");
        $("#confirmDialog").text(title.indexOf("Rename") >= 0 ? "Rename" : "Create");
        $("#dialog").removeClass("hidden");
        $("#dialogValue").trigger("focus").trigger("select");
    }
    function closeDialog() { $("#dialog").addClass("hidden"); dialogAction = null; }
    function cleanName(value) { return $.trim(value).replace(/\\/g, "/").replace(/^\/+|\/+$/g, ""); }
    function createFile(value) {
        var name = cleanName(value);
        if (!name) { throw new Error("Enter a file name."); }
        var base = selectedFolder();
        var path = uniquePath((base ? base + "/" : "") + name);
        project.files[path] = { content: "" };
        selectFile(path);
        saveProject();
        say("Created file " + path, "success");
    }
    function createFolder(value) {
        var name = cleanName(value);
        if (!name) { throw new Error("Enter a folder name."); }
        var base = selectedFolder();
        var path = uniquePath((base ? base + "/" : "") + name);
        var parts = path.split("/"), current = "";
        $.each(parts, function(_, part) {
            current = current ? current + "/" + part : part;
            if (!isFolder(current)) { project.folders.push(current); }
        });
        if ($.inArray(path, project.openFolders) === -1) { project.openFolders.push(path); }
        saveProject();
        renderTree();
        say("Created subfolder " + path, "success");
    }
    function renameItem(value) {
        var oldPath = project.selected, name = cleanName(value);
        if (!oldPath || !name) { throw new Error("Select an item and enter a new name."); }
        var base = parentPath(oldPath), newPath = (base ? base + "/" : "") + name;
        if (isFile(newPath) || isFolder(newPath)) { throw new Error("That name already exists."); }
        if (isFile(oldPath)) {
            project.files[newPath] = project.files[oldPath];
            delete project.files[oldPath];
        } else if (isFolder(oldPath)) {
            var prefix = oldPath + "/", movedFiles = {}, movedFolders = [];
            $.each(project.files, function(path, data) { if (path.indexOf(prefix) === 0) { movedFiles[path] = data; } });
            $.each(movedFiles, function(path, data) { project.files[newPath + path.slice(oldPath.length)] = data; delete project.files[path]; });
            $.each(project.folders, function(_, path) { if (path === oldPath || path.indexOf(prefix) === 0) { movedFolders.push(path); } });
            project.folders = $.grep(project.folders, function(path) { return $.inArray(path, movedFolders) === -1; });
            $.each(movedFolders, function(_, path) { project.folders.push(newPath + path.slice(oldPath.length)); });
        }
        project.openFiles = $.map(project.openFiles, function(path) { return path === oldPath || path.indexOf(oldPath + "/") === 0 ? [newPath + path.slice(oldPath.length)] : [path]; });
        project.openFolders = $.map(project.openFolders, function(path) { return path === oldPath || path.indexOf(oldPath + "/") === 0 ? [newPath + path.slice(oldPath.length)] : [path]; });
        project.selected = newPath;
        saveProject();
        updateEditor();
        say("Renamed to " + newPath, "success");
    }
    function deleteItem() {
        var path = project.selected;
        if (!path) { return; }
        if (isFile(path)) { delete project.files[path]; }
        else if (isFolder(path)) {
            $.each(Object.keys(project.files), function(_, file) { if (file === path || file.indexOf(path + "/") === 0) { delete project.files[file]; } });
            project.folders = $.grep(project.folders, function(folder) { return folder !== path && folder.indexOf(path + "/") !== 0; });
        }
        project.openFiles = $.grep(project.openFiles, function(file) { return file !== path && file.indexOf(path + "/") !== 0; });
        project.openFolders = $.grep(project.openFolders, function(folder) { return folder !== path && folder.indexOf(path + "/") !== 0; });
        project.selected = project.openFiles[0] || Object.keys(project.files)[0] || "";
        saveProject();
        updateEditor();
        say("Deleted " + path, "success");
    }
    function esc(value) {
        return String(value).replace(/[&<>"']/g, function(char) {
            return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char];
        });
    }
    function renderResult(result) {
        var $preview = $("#preview").empty();
        var $screen = $("<div>").addClass("rs-screen").css({
            background: result.screen.background || "#fff",
            padding: (Number(result.screen.padding) || 24) + "px"
        }).appendTo($preview);
        $.each(result.elements, function(index, item) {
            var props = item.props || {};
            if (item.type === "text") {
                $("<p>").addClass("rs-text").css({
                    fontSize: (Number(props.size) || 16) + "px",
                    color: props.color || "#222"
                }).text(props.value == null ? "" : props.value).appendTo($screen);
            } else if (item.type === "button") {
                var $button = $("<button>").addClass("rs-button").css("background", props.color || "#2563eb")
                    .text(props.value == null ? "Button" : props.value).appendTo($screen);
                $button.on("click", function() {
                    if (!props.onClick) { return; }
                    try {
                        result.call(props.onClick, []);
                    } catch (error) {
                        say("Button event error: " + error.message, "error");
                    }
                });
            } else {
                var $menu = $("<nav>").addClass("rs-" + item.type).appendTo($screen);
                $.each(props.items || [], function(_, option) {
                    $("<button>").addClass("rs-menu-button").text(option.text || option.label || "Item")
                        .on("click", function() { say("Selected " + $(this).text(), "success"); }).appendTo($menu);
                });
            }
        });
        $("#previewPane").removeClass("hidden");
        $("#editorPane").addClass("hidden");
        lastBuild = {
            html: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(result.appName)}</title><link rel="stylesheet" href="style.css"></head><body>${$screen[0].outerHTML}<script src="app.js"><\\/script></body></html>`,
            css: "body{margin:0;font-family:Arial,sans-serif}.rs-screen{min-height:100vh;box-sizing:border-box}.rs-text{line-height:1.5}.rs-button{border:0;border-radius:7px;padding:10px 15px;color:white;cursor:pointer}.rs-navbar,.rs-bottomnav{display:flex;gap:8px;flex-wrap:wrap;padding:12px;background:#f1f5f9}.rs-sidebar{display:flex;flex-direction:column;gap:6px;width:180px;padding:12px;background:#f1f5f9}.rs-tabs,.rs-dropdown{display:flex;gap:7px;flex-wrap:wrap}.rs-menu-button{border:0;border-radius:6px;padding:8px 11px;cursor:pointer}@media(max-width:600px){.rs-sidebar{width:auto;flex-direction:row}}",
            js: "document.querySelectorAll('.rs-menu-button').forEach(function(button){button.addEventListener('click',function(){console.log('Selected '+button.textContent);});});"
        };
    }
    function runProject() {
        if (!isFile(project.selected) || !project.selected.endsWith(".rsps")) {
            say("Select a .rsps file to run.", "error");
            return;
        }
        $("#output").empty();
        $("#runStatus").text("Running");
        status("Running Responsibility");
        try {
            currentResult = Responsibility.run(project.files[project.selected].content, {
                onPrint: function(message) { say(message); },
                onAlert: function(message) { say("Alert: " + message, "success"); }
            });
            renderResult(currentResult);
            $("#runStatus").text("Success");
            status("Program ran successfully");
            say(currentResult.appName + " started successfully.", "success");
            $("#run").prop("disabled", true);
            $("#stop").prop("disabled", false);
        } catch (error) {
            $("#runStatus").text("Error");
            status("Execution failed");
            say(error.message, "error");
        }
    }
    function stopProject() {
        $("#run").prop("disabled", false);
        $("#stop").prop("disabled", true);
        $("#runStatus").text("Stopped");
        $("#previewPane").addClass("hidden");
        $("#editorPane").removeClass("hidden");
        status("Application stopped");
        say("Application stopped.", "success");
    }
    function download(name, content, type) {
        var url = URL.createObjectURL(new Blob([content], { type: type || "text/plain" }));
        var $link = $("<a>").attr({ href: url, download: name }).appendTo("body");
        $link[0].click();
        $link.remove();
        URL.revokeObjectURL(url);
    }

    $("#newFile").on("click", function() { openDialog("Create file", "Create a file in the selected folder.", "main.rsps", createFile); });
    $("#newFolder").on("click", function() { openDialog("Create subfolder", "Create a nested folder in the selected folder.", "components", createFolder); });
    $("#rename").on("click", function() {
        if (!project.selected) { say("Select a file or folder first.", "error"); return; }
        openDialog("Rename item", "Enter the new name.", "new-name", renameItem, fileName(project.selected));
    });
    $("#delete").on("click", function() {
        if (!project.selected) { say("Select an item first.", "error"); return; }
        if (window.confirm("Delete " + project.selected + "?")) { deleteItem(); }
    });
    $("#confirmDialog").on("click", function() {
        if (!dialogAction) { return; }
        try { dialogAction($("#dialogValue").val()); closeDialog(); }
        catch (error) { $("#dialogText").text(error.message); }
    });
    $("#cancelDialog").on("click", closeDialog);
    $("#dialogValue").on("keydown", function(event) {
        if (event.key === "Enter") { $("#confirmDialog").trigger("click"); }
        if (event.key === "Escape") { closeDialog(); }
    });
    $("#tree").on("click", ".tree-row", function() {
        var path = $(this).attr("data-path");
        if ($(this).attr("data-type") === "folder") {
            if ($.inArray(path, project.openFolders) === -1) { project.openFolders.push(path); }
            else { project.openFolders = $.grep(project.openFolders, function(item) { return item !== path; }); }
            project.selected = path;
            renderTree();
        } else { selectFile(path); }
    });
    $("#tree").on("contextmenu", ".tree-row", function(event) {
        event.preventDefault();
        var path = $(this).attr("data-path");
        project.selected = path;
        if (isFolder(path)) {
            openDialog("Create subfolder", "Create a child folder inside " + path + ".", "new-folder", createFolder);
        } else {
            renderTree();
            say("Selected " + path + ". Use Rename or Delete in the toolbar.", "success");
        }
    });
    $("#tabs").on("click", ".tab", function() { selectFile($(this).attr("data-path")); });
    $("#editor").on("input", function() {
        if (isFile(project.selected)) { project.files[project.selected].content = $(this).val(); }
        updateNumbers();
        status("Unsaved changes");
    }).on("keyup click", updateCursor).on("scroll", function() { $("#numbers").scrollTop($(this).scrollTop()); })
      .on("keydown", function(event) {
        if (event.key === "Tab") {
            event.preventDefault();
            var start = this.selectionStart, end = this.selectionEnd, value = this.value;
            this.value = value.slice(0, start) + "    " + value.slice(end);
            this.selectionStart = this.selectionEnd = start + 4;
            $(this).trigger("input");
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveProject(); }
        if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); runProject(); }
    });
    $("#save").on("click", saveProject);
    $("#run").on("click", runProject);
    $("#stop").on("click", stopProject);
    $("#clear").on("click", function() { $("#output").empty(); $("#runStatus").text("Ready"); });
    $("#open").on("click", function() { $("#filePicker").trigger("click"); });
    $("#filePicker").on("change", function(event) {
        var file = event.target.files[0];
        if (!file) { return; }
        var reader = new FileReader();
        reader.onload = function(loadEvent) {
            var path = uniquePath(file.name);
            project.files[path] = { content: loadEvent.target.result };
            selectFile(path);
            saveProject();
            say("Imported " + file.name, "success");
        };
        reader.readAsText(file);
        $(this).val("");
    });
    $("#exportRsps").on("click", function() {
        if (!isFile(project.selected)) { say("Select a file first.", "error"); return; }
        download(fileName(project.selected), project.files[project.selected].content, "text/plain");
        say("Exported " + fileName(project.selected), "success");
    });
    $("#exportWeb").on("click", function() {
        if (!lastBuild) { runProject(); }
        if (!lastBuild) { return; }
        download("index.html", lastBuild.html, "text/html");
        download("style.css", lastBuild.css, "text/css");
        download("app.js", lastBuild.js, "text/javascript");
        say("Exported index.html, style.css and app.js. See README for current export limitations.", "success");
    });
    $("#settings").on("click", function() { $("#fps").val(project.fps); $("#settingsDialog").removeClass("hidden"); });
    $("#cancelSettings").on("click", function() { $("#settingsDialog").addClass("hidden"); });
    $("#saveSettings").on("click", function() {
        var fps = Number($("#fps").val());
        if (!Number.isInteger(fps) || fps < 1 || fps > 240) { say("FPS must be an integer from 1 to 240.", "error"); return; }
        project.fps = fps;
        $("#fpsStatus").text("Target FPS: " + fps);
        $("#settingsDialog").addClass("hidden");
        saveProject();
        say("Project target FPS set to " + fps + ".", "success");
    });

    loadProject();
    $("#projectName").text(project.name);
    $("#fpsStatus").text("Target FPS: " + project.fps);
    renderTree();
    updateEditor();
    $("#stop").prop("disabled", true);
});