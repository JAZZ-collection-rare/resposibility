function exportasweb(){
    let title = "responsibility";
    let links = "";
    let scripts = "";

    var rawcode = $("#editor").val();
    var splited_by_head = rawcode.split("<headres>");
    var cooked_code_1st = "";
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