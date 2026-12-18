const files = ["main.rpsv"];
const codes = [""];
let right_file = 0;
let preview_frame = null;

function add_output(message, type){
    const line = $('<div class="message"></div>').addClass(type || "").text(message);
    $("#output").append(line);
    $("#output").scrollTop($("#output")[0].scrollHeight);
}

function update_status(message){
    $("#status").text(message);
    $("#runStatus").text(message);
}

function file_extension(file_name){
    const parts = file_name.split(".");
    return parts.length > 1 ? parts.pop().toLowerCase() : "";
}

function file_base_name(file_name){
    const parts = file_name.split("/").pop().split("\\").pop().split(".");
    parts.pop();
    return parts.join(".") || "page";
}

function download_file(file_name, content, type){
    const blob = new Blob([content], {type: type || "text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file_name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function parse_headres(source){
    const result = {
        title: "responsibility",
        links: [],
        scripts: [],
        source: source
    };

    result.source = result.source.replace(/<headres>([\s\S]*?)<headres>/g, function(full, content){
        const lines = content.split(/\r?\n/);
        for(let i = 0; i < lines.length; i++){
            const line = lines[i].trim();
            if(line.indexOf("title>") === 0){
                result.title = line.substring(6).trim() || result.title;
            }else if(line.indexOf("link>") === 0){
                const link = line.substring(5).trim();
                if(link){
                    result.links.push(link);
                }
            }else if(line.indexOf("script>") === 0){
                const script = line.substring(7).trim();
                if(script){
                    result.scripts.push(script);
                }
            }
        }
        return "";
    });

    return result;
}

function compile_bodyres(source){
    const result = {
        javascript: "",
        source: source,
        errors: []
    };

    result.source = result.source.replace(/<bodyres>([\s\S]*?)<bodyres>/g, function(full, content){
        const line_break = content.indexOf("\n");
        if(line_break === -1){
            result.errors.push("A bodyres block needs a function name and HTML content.");
            return "";
        }

        const header = content.substring(0, line_break).trim();
        const body = content.substring(line_break + 1);
        const definition = header.split(":");
        const function_name = definition[0].trim();
        const parameters = definition.length > 1 ? definition.slice(1).join(":").split(",").map(function(item){
            return item.trim();
        }).filter(Boolean) : [];

        if(!/^[A-Za-z_$][\w$]*$/.test(function_name)){
            result.errors.push("Invalid bodyres function name: " + function_name);
            return "";
        }

        for(let i = 0; i < parameters.length; i++){
            if(!/^[A-Za-z_$][\w$]*$/.test(parameters[i])){
                result.errors.push("Invalid parameter in bodyres " + function_name + ": " + parameters[i]);
                return "";
            }
        }

        const expressions = [];
        let html_template = body.replace(/'\s*\+\s*([\s\S]*?)\s*\+\s*'/g, function(match, expression){
            const marker = "\u0000RPSV" + expressions.length + "\u0000";
            expressions.push(expression.trim());
            return marker;
        });

        html_template = html_template
            .replace(/`/g, "\\`")
            .replace(/\$\{/g, "\\${");

        for(let i = 0; i < expressions.length; i++){
            html_template = html_template.replace("\u0000RPSV" + i + "\u0000", "${" + expressions[i] + "}");
        }

        result.javascript += "function " + function_name + "(" + parameters.join(", ") + "){\n";
        result.javascript += "    var html = `" + html_template + "`;\n";
        result.javascript += "    if(document.body){\n";
        result.javascript += "        document.body.insertAdjacentHTML(\"beforeend\", html);\n";
        result.javascript += "    }\n";
        result.javascript += "    return html;\n";
        result.javascript += "}\n\n";
        return "";
    });

    return result;
}

function parse_styleres(source){
    const result = {
        css: "",
        source: source,
        errors: []
    };

    result.source = result.source.replace(/<styleres>([\s\S]*?)<styleres>/g, function(full, content){
        const lines = content.replace(/^\r?\n/, "").split(/\r?\n/);
        const selector = (lines.shift() || "").trim();
        if(!selector){
            result.errors.push("A styleres block is missing its CSS selector.");
            return "";
        }

        const declarations = [];
        for(let i = 0; i < lines.length; i++){
            const declaration = lines[i].trim();
            if(declaration){
                declarations.push(declaration.endsWith(";") ? declaration : declaration + ";");
            }
        }

        if(declarations.length){
            result.css += selector + " {\n    " + declarations.join("\n    ") + "\n}\n\n";
        }
        return "";
    });

    return result;
}

function compile_responsibility(file_name, source){
    const head = parse_headres(source);
    const styles = parse_styleres(head.source);
    const bodies = compile_bodyres(styles.source);
    const resource_folder = file_base_name(file_name);
    const css_path = resource_folder + "/style.css";
    const js_path = resource_folder + "/script.js";
    const errors = head.errors || [];

    const javascript = bodies.javascript +
        "function change_page(page){\n" +
        "    page = String(page);\n" +
        "    if(page.indexOf(\".\") === -1){\n" +
        "        page += \".html\";\n" +
        "    }\n" +
        "    window.location.href = page;\n" +
        "}\n\n" +
        "function add_block(name){\n" +
        "    name = String(name);\n" +
        "    if(typeof window[name] === \"function\"){\n" +
        "        return window[name]();\n" +
        "    }\n" +
        "    console.error(\"Responsibility block not found: \" + name);\n" +
        "}\n\n" +
        bodies.source.trim() + "\n";

    let html = "<!doctype html>\n<html lang=\"en\">\n<head>\n";
    html += "<meta charset=\"utf-8\">\n";
    html += "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n";
    html += "<title>" + head.title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</title>\n";

    for(let i = 0; i < head.links.length; i++){
        html += "<link rel=\"stylesheet\" href=\"" + head.links[i] + "\">\n";
    }
    html += "<link rel=\"stylesheet\" href=\"" + css_path + "\">\n";
    html += "</head>\n<body>\n";

    for(let i = 0; i < head.scripts.length; i++){
        html += "<script src=\"" + head.scripts[i] + "\"></script>\n";
    }
    html += "<script src=\"" + js_path + "\"></script>\n";
    html += "</body>\n</html>";

    return {
        html: html,
        css: styles.css,
        javascript: javascript,
        resource_folder: resource_folder,
        errors: errors.concat(styles.errors, bodies.errors)
    };
}

function show_preview(html){
    $("#editorPane").addClass("hidden");
    $("#previewPane").removeClass("hidden");
    $("#preview").empty();

    preview_frame = document.createElement("iframe");
    preview_frame.setAttribute("title", "Responsibility preview");
    preview_frame.style.width = "100%";
    preview_frame.style.height = "100%";
    preview_frame.style.minHeight = "300px";
    preview_frame.style.border = "0";
    preview_frame.style.background = "white";
    $("#preview").append(preview_frame);
    preview_frame.srcdoc = html;
}

function run_file(){
    codes[right_file] = $("#editor").val();
    const file_name = files[right_file];
    if(!file_name){
        return;
    }

    const extension = file_extension(file_name);
    let html = "";

    if(extension === "rpsv"){
        const compiled = compile_responsibility(file_name, codes[right_file]);
        html = compiled.html.replace("</head>", "<style>" + compiled.css + "</style>\n</head>");
        html = html.replace("<script src=\"" + compiled.resource_folder + "/script.js\"></script>", "<script>" + compiled.javascript.replace(/<\/script/gi, "<\\/script") + "</script>");
        for(let i = 0; i < compiled.errors.length; i++){
            add_output(compiled.errors[i], "error");
        }
    }else if(extension === "html"){
        html = codes[right_file];
    }else if(extension === "css"){
        html = "<!doctype html><html><head><style>" + codes[right_file] + "</style></head><body><h2>CSS preview</h2></body></html>";
    }else if(extension === "js"){
        html = "<!doctype html><html><body><script>" + codes[right_file].replace(/<\/script/gi, "<\\/script") + "</script></body></html>";
    }else{
        add_output("This file type cannot be previewed.", "error");
        return;
    }

    show_preview(html);
    $("#stop").prop("disabled", false);
    update_status("Running " + file_name);
    add_output("Preview started: " + file_name, "success");
}

function stop_file(){
    $("#preview").empty();
    $("#previewPane").addClass("hidden");
    $("#editorPane").removeClass("hidden");
    preview_frame = null;
    $("#stop").prop("disabled", true);
    update_status("Stopped");
}

function reload_files(){
    $("#tree").html("");
    $("#tabs").html("");
    let count = 0;

    for(let i = 0; i < files.length; i++){
        if(files[i] !== undefined){
            count++;
            const extension = file_extension(files[i]);
            let file_class = "other-files";
            if(extension === "rpsv" || extension === "js"){
                file_class = "js-files";
            }else if(extension === "html"){
                file_class = "html-files";
            }else if(extension === "css"){
                file_class = "css-files";
            }

            const row = $('<div class="tree-row"></div>').addClass(file_class);
            if(i === right_file){
                row.addClass("selected");
            }
            row.append($('<span class="tree-icon">▣</span>'));
            row.append($('<span class="tree-name"></span>').text(files[i]));
            row.on("click", function(){
                edit_file(i);
            });
            $("#tree").append(row);

            const tab = $('<button class="tab"></button>').text(files[i]);
            if(i === right_file){
                tab.addClass("active");
            }
            tab.on("click", function(){
                edit_file(i);
            });
            $("#tabs").append(tab);
        }
    }

    $("#fileCount").text(count);
    $("#projectName").text("Responsibility Project");
}

function new_file(){
    const file_name = prompt("Enter file name", "page.rpsv");
    if(!file_name){
        return;
    }
    if(file_name.indexOf(".") === -1){
        alert("Please include a file extension, for example: page.rpsv");
        return;
    }
    files.push(file_name);
    codes.push("");
    right_file = files.length - 1;
    $("#editor").val("");
    reload_files();
    update_line_numbers();
}

function edit_file(num){
    if(files[num] === undefined){
        return;
    }
    codes[right_file] = $("#editor").val();
    right_file = num;
    $("#editor").val(codes[num] || "");
    reload_files();
    update_line_numbers();
    update_status("Editing " + files[num]);
}

function rename_file(){
    if(files[right_file] === undefined){
        return;
    }
    const file_name = prompt("Enter new file name", files[right_file]);
    if(!file_name){
        return;
    }
    if(file_name.indexOf(".") === -1){
        alert("Please include a file extension.");
        return;
    }
    files[right_file] = file_name;
    reload_files();
    update_status("Renamed file");
}

function delete_file(){
    if(files[right_file] === undefined){
        return;
    }
    if(confirm("Are you sure you want to delete '" + files[right_file] + "'?")){
        files.splice(right_file, 1);
        codes.splice(right_file, 1);
        if(files.length === 0){
            files.push("main.rpsv");
            codes.push("");
        }
        right_file = Math.max(0, right_file - 1);
        $("#editor").val(codes[right_file] || "");
        reload_files();
        update_line_numbers();
        update_status("File deleted");
    }
}

function update_line_numbers(){
    const line_count = $("#editor").val().split("\n").length;
    let numbers = "";
    for(let i = 1; i <= line_count; i++){
        numbers += i + "\n";
    }
    $("#numbers").text(numbers);
}

function save_file(){
    codes[right_file] = $("#editor").val();
    download_file(files[right_file], codes[right_file], "text/plain;charset=utf-8");
    update_status("Saved " + files[right_file]);
}

function open_file(file){
    const reader = new FileReader();
    reader.onload = function(){
        const name = file.name;
        const existing = files.indexOf(name);
        if(existing !== -1){
            codes[existing] = String(reader.result);
            right_file = existing;
        }else{
            files.push(name);
            codes.push(String(reader.result));
            right_file = files.length - 1;
        }
        $("#editor").val(codes[right_file]);
        reload_files();
        update_line_numbers();
        update_status("Opened " + name);
    };
    reader.readAsText(file);
}

function crc32(bytes){
    let crc = -1;
    for(let i = 0; i < bytes.length; i++){
        crc ^= bytes[i];
        for(let j = 0; j < 8; j++){
            crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
        }
    }
    return (crc ^ -1) >>> 0;
}

function create_zip(zip_files){
    const encoder = new TextEncoder();
    const local_parts = [];
    const central_parts = [];
    let offset = 0;

    for(let i = 0; i < zip_files.length; i++){
        const name = encoder.encode(zip_files[i].name);
        const data = typeof zip_files[i].content === "string" ? encoder.encode(zip_files[i].content) : zip_files[i].content;
        const crc = crc32(data);
        const local = new Uint8Array(30 + name.length + data.length);
        const local_view = new DataView(local.buffer);
        local_view.setUint32(0, 0x04034b50, true);
        local_view.setUint16(4, 20, true);
        local_view.setUint16(6, 0x0800, true);
        local_view.setUint16(8, 0, true);
        local_view.setUint32(14, crc, true);
        local_view.setUint32(18, data.length, true);
        local_view.setUint32(22, data.length, true);
        local_view.setUint16(26, name.length, true);
        local.set(name, 30);
        local.set(data, 30 + name.length);
        local_parts.push(local);

        const central = new Uint8Array(46 + name.length);
        const central_view = new DataView(central.buffer);
        central_view.setUint32(0, 0x02014b50, true);
        central_view.setUint16(4, 20, true);
        central_view.setUint16(6, 20, true);
        central_view.setUint16(8, 0x0800, true);
        central_view.setUint16(10, 0, true);
        central_view.setUint32(16, crc, true);
        central_view.setUint32(20, data.length, true);
        central_view.setUint32(24, data.length, true);
        central_view.setUint16(28, name.length, true);
        central_view.setUint32(42, offset, true);
        central.set(name, 46);
        central_parts.push(central);
        offset += local.length;
    }

    let central_size = 0;
    for(let i = 0; i < central_parts.length; i++){
        central_size += central_parts[i].length;
    }

    const end = new Uint8Array(22);
    const end_view = new DataView(end.buffer);
    end_view.setUint32(0, 0x06054b50, true);
    end_view.setUint16(8, zip_files.length, true);
    end_view.setUint16(10, zip_files.length, true);
    end_view.setUint32(12, central_size, true);
    end_view.setUint32(16, offset, true);

    return new Blob(local_parts.concat(central_parts, [end]), {type: "application/zip"});
}

function exportasweb(num){
    if(num === undefined){
        num = right_file;
    }
    codes[num] = num === right_file ? $("#editor").val() : codes[num];

    const output_files = [];
    const rendered_names = [];

    for(let i = 0; i < files.length; i++){
        if(files[i] === undefined){
            continue;
        }
        const extension = file_extension(files[i]);
        const file_name = files[i];
        if(extension === "rpsv"){
            const compiled = compile_responsibility(file_name, codes[i] || "");
            output_files.push({name: file_base_name(file_name) + ".html", content: compiled.html});
            output_files.push({name: compiled.resource_folder + "/style.css", content: compiled.css});
            output_files.push({name: compiled.resource_folder + "/script.js", content: compiled.javascript});
            rendered_names.push(file_name);
            for(let j = 0; j < compiled.errors.length; j++){
                add_output(compiled.errors[j], "error");
            }
        }else if(extension === "html" || extension === "css" || extension === "js"){
            output_files.push({name: file_name, content: codes[i] || ""});
        }
    }

    if(output_files.length === 0){
        add_output("There are no files to export.", "error");
        return;
    }

    const zip = create_zip(output_files);
    const url = URL.createObjectURL(zip);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tadart-web-project.zip";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    update_status("Web project exported");
    add_output("Exported " + rendered_names.length + " Responsibility file(s) as HTML/CSS/JS.", "success");
}

function export_rsps(){
    codes[right_file] = $("#editor").val();
    download_file(files[right_file], codes[right_file], "text/plain;charset=utf-8");
    add_output("Responsibility source exported.", "success");
}

$(function(){
    $("#editor").val(codes[0]);
    reload_files();
    update_line_numbers();

    $("#editor").on("input", function(){
        codes[right_file] = $(this).val();
        update_line_numbers();
    });
    $("#editor").on("scroll", function(){
        $("#numbers").scrollTop($(this).scrollTop());
    });
    $("#editor").on("keyup click", function(){
        const text = this.value.substring(0, this.selectionStart);
        const lines = text.split("\n");
        $("#cursor").text("Ln " + lines.length + ", Col " + (lines[lines.length - 1].length + 1));
    });

    $("#newFile").on("click", new_file);
    $("#rename").on("click", rename_file);
    $("#delete").on("click", delete_file);
    $("#open").on("click", function(){
        $("#filePicker").trigger("click");
    });
    $("#filePicker").on("change", function(){
        if(this.files && this.files[0]){
            open_file(this.files[0]);
            this.value = "";
        }
    });
    $("#save").on("click", save_file);
    $("#exportRsps").on("click", export_rsps);
    $("#exportWeb").on("click", function(){
        codes[right_file] = $("#editor").val();
        exportasweb();
    });
    $("#run").on("click", run_file);
    $("#stop").on("click", stop_file);
    $("#clear").on("click", function(){
        $("#output").empty();
    });
    $("#cancelDialog").on("click", function(){
        $("#dialog").addClass("hidden");
    });
    $("#settings").on("click", function(){
        $("#settingsDialog").removeClass("hidden");
    });
    $("#cancelSettings").on("click", function(){
        $("#settingsDialog").addClass("hidden");
    });
    $("#saveSettings").on("click", function(){
        const fps = Math.max(1, Math.min(240, Number($("#fps").val()) || 60));
        $("#fpsStatus").text("Target FPS: " + fps);
        $("#settingsDialog").addClass("hidden");
        add_output("Target FPS set to " + fps + ".", "success");
    });

    $("#stop").prop("disabled", true);
    update_status("Ready");
});
