const files = ["main.asap"];
const codes = [""]
let right_file = 0;

function exportasweb(num){
    if(num == undefined){
        num = right_file;
    }
    var title = "responsibility";
    var links = "";
    var scripts = "";
    
    codes[num] = $("#editor").val();
    let rawcode = codes[num];
    let splited_by_head = rawcode.split("<headres>");
    let cooked_code_1st = "";
    for(var i=0;splited_by_head.length > i;i++){
        if (i % 2 === 0){
            cooked_code_1st = cooked_code_1st + splited_by_head[i];
        }else{
            var split_title = splited_by_head[i].split("title>");
            for(var j=0;split_title.length > j;j++){
                if (j != 0){
                    var cook_title = split_title[j].split("\n");
                    title = cook_title[0];
                }
            }
            
            var split_link = splited_by_head[i].split("link>");
            for(var j=0;split_link.length > j;j++){
                if (j != 0){
                    try{
                        var cook_link = split_link[j].split("\n");
                        links = links + '<link rel="stylesheet" href="' + cook_link[0] + '">\n';
                    }
                    catch{
                        links = links + '<link rel="stylesheet" href="' + cook_link[j] + '">\n';
                    }
                }
            }

            var split_script = splited_by_head[i].split("script>");
            for(var j=0;split_script.length > j;j++){
                if (j != 0){
                    var cook_script = split_script[j].split("\n");
                    scripts = scripts + '<script src="' + cook_script[0] + '"></script>\n';
                }
            }
        }
    }
    var splited_by_style = cooked_code_1st.split("<styleres>");
    var cooked_code_2st = "";
    for(var i=0;splited_by_style.length > i;i++){
        if (i % 2 === 0){
            cooked_code_2st = cooked_code_2st + splited_by_style[i];
        }else{
            var separate_name = splited_by_style[i].split("\n");
            var separate_value = "";
            for(var j=1;separate_name.length > j;j++){
                separate_value = separate_value + separate_name[j];
            }
            var separate_var = separate_name[0].split(":");
            if(separate_var[1] == undefined){
                cooked_code_2st = cooked_code_2st + "function " + separate_name[0] + "(){\n return '" + separate_value + "';\n}"
            }else{
                cooked_code_2st = cooked_code_2st + "function " + separate_var[0] + "(" + separate_var[1] + "){\n return '" + separate_value + "';\n}"
            }
        }
    }
    alert(cooked_code_2st);
}

function reload_files(){
    $("#tree").html("");
    $("#tabs").html("");
    for(var i = 0;i < files.length;i++){
        if(files[i] != undefined){
            var file_format = files[i].split(".");
            if(file_format[i] == "rpsv" || file_format[i] == "js"){
                $("#tree").append('<div class="js-files" onclick="edit_file(' + i + ')">▣ <span>' + files[i] + '</span></div>');
            }else if(file_format[i] == "html"){
                $("#tree").append('<div class="html-files" onclick="edit_file(' + i + ')">▣ <span>' + files[i] + '</span></div>');
            }else if(file_format[i] == "css"){
                $("#tree").append('<div class="css-files" onclick="edit_file(' + i + ')">▣ <span>' + files[i] + '</span></div>');
            }else{
                $("#tree").append('<div class="other-files" onclick="edit_file(' + i + ')">▣ <span>' + files[i] + '</span></div>');
            }
            if(right_file == i){
                console.log(i);
                console.log(right_file)
                $("#tabs").append('<button class="tab active">' + files[i] + '</button>');
            }else{
                $("#tabs").append('<button class="tab" onclick="edit_file(' + i + ')">' + files[i] + '</button>');
            }
        }
    }
}
function new_file(){
    var file_name = prompt("enter file name","first.rpsv");
    var cooked_file_name = file_name + ".";
    if(cooked_file_name.split('.')[0] == file_name){
        alert("please enter name correct");
        new_file();
    }else{
        files[files.length] = file_name;
        codes[files.length] = "";
        reload_files();
    }
}

function edit_file(num){
    codes[right_file] = $("#editor").val();
    $("#editor").val(codes[num]);
    right_file = num;
    reload_files();
}
function rename_file(){
    var file_name = prompt("enter file name","first.rpsv");
    var cooked_file_name = file_name + ".";
    if(cooked_file_name.split('.')[0] == file_name){
        alert("please enter name correct");
        new_file();
    }else{
        files[right_file] = file_name;
        reload_files();
    }
}

function delete_file(){
    if(confirm("are you sure you want delete '" + files[right_file] + "'") == 1){
        files[right_file] = undefined;
        codes[right_file] = undefined;
        reload_files();
    }
}
//$("#output").append('<div class="logline ok">Program executed successfully.</div>');
//$("#output").append('<div class="logline error">Something went wrong.</div>');